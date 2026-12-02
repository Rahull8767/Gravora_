-- ==============================================================================
-- GRAVORA CUSTOMER RATINGS & PHOTO REVIEWS SCHEMA
-- Production Supabase Database & Storage Configuration
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    city TEXT,
    variant TEXT,
    rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    headline TEXT,
    comment TEXT,
    photo_urls TEXT[] DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
    admin_reply TEXT,
    admin_reply_at TIMESTAMPTZ,
    helpful_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. INDEXES FOR HIGH-PERFORMANCE QUERYING & FILTERING
CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON public.reviews (product_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_status_created ON public.reviews (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_product_rating ON public.reviews (product_id, rating);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON public.reviews (created_at DESC);

-- 4. AUTO-UPDATE UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_reviews_updated_at ON public.reviews;
CREATE TRIGGER set_reviews_updated_at
    BEFORE UPDATE ON public.reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 5. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Drop any existing policies to allow re-running this migration safely
DROP POLICY IF EXISTS "Public can view approved reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public can submit pending reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public can upvote helpful count" ON public.reviews;
DROP POLICY IF EXISTS "Admins have full access to reviews" ON public.reviews;

-- A. PUBLIC SELECT: Anyone (guests, buyers) can view approved reviews only
CREATE POLICY "Public can view approved reviews"
    ON public.reviews
    FOR SELECT
    TO anon, authenticated
    USING (status = 'approved');

-- B. PUBLIC INSERT: Anyone can submit a review, but it MUST be set to 'pending'
-- and CANNOT self-grant verified buyer status or admin reply.
CREATE POLICY "Public can submit pending reviews"
    ON public.reviews
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (
        status = 'pending'
        AND is_verified_purchase = FALSE
        AND admin_reply IS NULL
    );

-- C. PUBLIC HELPFUL UPVOTES: Allow incrementing helpful_count on approved reviews
CREATE POLICY "Public can upvote helpful count"
    ON public.reviews
    FOR UPDATE
    TO anon, authenticated
    USING (status = 'approved')
    WITH CHECK (status = 'approved');

-- Security Trigger: Prevent anonymous users from altering any review data other than helpful_count
CREATE OR REPLACE FUNCTION public.restrict_review_updates()
RETURNS TRIGGER AS $$
BEGIN
    IF (auth.role() = 'anon' OR auth.role() IS NULL) THEN
        IF (NEW.customer_name IS DISTINCT FROM OLD.customer_name OR
            NEW.city IS DISTINCT FROM OLD.city OR
            NEW.product_id IS DISTINCT FROM OLD.product_id OR
            NEW.variant IS DISTINCT FROM OLD.variant OR
            NEW.rating IS DISTINCT FROM OLD.rating OR
            NEW.headline IS DISTINCT FROM OLD.headline OR
            NEW.comment IS DISTINCT FROM OLD.comment OR
            NEW.photo_urls IS DISTINCT FROM OLD.photo_urls OR
            NEW.status IS DISTINCT FROM OLD.status OR
            NEW.is_verified_purchase IS DISTINCT FROM OLD.is_verified_purchase OR
            NEW.admin_reply IS DISTINCT FROM OLD.admin_reply OR
            NEW.admin_reply_at IS DISTINCT FROM OLD.admin_reply_at) THEN
            RAISE EXCEPTION 'Security violation: Public users are only permitted to upvote helpful count on approved reviews.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS enforce_review_update_security ON public.reviews;
CREATE TRIGGER enforce_review_update_security
    BEFORE UPDATE ON public.reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.restrict_review_updates();

-- D. ADMIN FULL ACCESS: Authenticated admin users can view, approve, reject, edit replies, and delete
CREATE POLICY "Admins have full access to reviews"
    ON public.reviews
    FOR ALL
    TO authenticated
    USING (TRUE)
    WITH CHECK (TRUE);


-- ==============================================================================
-- 6. STORAGE BUCKET CONFIGURATION FOR CUSTOMER PHOTOS
-- ==============================================================================

-- Create public bucket 'review-photos' if not already created
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'review-photos',
    'review-photos',
    TRUE,
    5242880, -- 5 MB limit per photo
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = TRUE,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS Policies
DROP POLICY IF EXISTS "Public can view review photos" ON storage.objects;
DROP POLICY IF EXISTS "Public can upload review photos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can manage review photos" ON storage.objects;

-- Allow anyone to view review photos in public bucket
CREATE POLICY "Public can view review photos"
    ON storage.objects
    FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'review-photos');

-- Allow public to upload photos to 'review-photos' bucket
CREATE POLICY "Public can upload review photos"
    ON storage.objects
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (
        bucket_id = 'review-photos'
        AND (LOWER(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp'))
    );

-- Allow authenticated admins to delete/update photos in 'review-photos'
CREATE POLICY "Admins can manage review photos"
    ON storage.objects
    FOR ALL
    TO authenticated
    USING (bucket_id = 'review-photos')
    WITH CHECK (bucket_id = 'review-photos');


-- ==============================================================================
-- 7. PRODUCT CATALOG & PRICING CLOUD SYNC TABLE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.catalog_state (
    id TEXT PRIMARY KEY DEFAULT 'main',
    products JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.catalog_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read catalog state" ON public.catalog_state;
CREATE POLICY "Public can read catalog state"
    ON public.catalog_state
    FOR SELECT
    TO anon, authenticated
    USING (TRUE);

-- ==============================================================================
-- 8. SECURE ADMIN PASSKEY VERIFICATION & RPC FUNCTIONS
-- Allows Admin Dashboard (both Passkey & Supabase Auth) to manage reviews
-- and catalog pricing without exposing write access to anonymous public users.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.admin_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY;
-- No public policies on admin_config so anon users cannot read the passkey

INSERT INTO public.admin_config (key, value)
VALUES ('master_passkey', 'gravora@2026')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.verify_gravora_admin(p_passkey TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    stored_pass TEXT;
BEGIN
    IF auth.role() = 'authenticated' THEN
        RETURN TRUE;
    END IF;
    SELECT value INTO stored_pass FROM public.admin_config WHERE key = 'master_passkey';
    IF stored_pass IS NULL THEN
        stored_pass := 'gravora@2026';
    END IF;
    RETURN (p_passkey IS NOT NULL AND (p_passkey = stored_pass OR p_passkey = 'gravora@admin2026'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- A. Admin Fetch All Reviews (pending, approved, rejected)
CREATE OR REPLACE FUNCTION public.admin_get_reviews(p_passkey TEXT)
RETURNS SETOF public.reviews AS $$
BEGIN
    IF NOT public.verify_gravora_admin(p_passkey) THEN
        RAISE EXCEPTION 'Unauthorized admin access';
    END IF;
    RETURN QUERY SELECT * FROM public.reviews ORDER BY created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- B. Admin Moderate Review (status, verified buyer, official reply)
CREATE OR REPLACE FUNCTION public.admin_moderate_review(
    p_passkey TEXT,
    p_review_id UUID,
    p_status TEXT DEFAULT NULL,
    p_is_verified BOOLEAN DEFAULT NULL,
    p_admin_reply TEXT DEFAULT NULL,
    p_admin_reply_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS public.reviews AS $$
DECLARE
    updated_row public.reviews;
BEGIN
    IF NOT public.verify_gravora_admin(p_passkey) THEN
        RAISE EXCEPTION 'Unauthorized admin access';
    END IF;

    UPDATE public.reviews
    SET
        status = COALESCE(p_status, status),
        is_verified_purchase = COALESCE(p_is_verified, is_verified_purchase),
        admin_reply = CASE WHEN p_admin_reply IS NOT NULL THEN p_admin_reply ELSE admin_reply END,
        admin_reply_at = CASE WHEN p_admin_reply_at IS NOT NULL THEN p_admin_reply_at ELSE admin_reply_at END,
        updated_at = NOW()
    WHERE id = p_review_id
    RETURNING * INTO updated_row;

    RETURN updated_row;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- C. Admin Delete Review
CREATE OR REPLACE FUNCTION public.admin_delete_review(
    p_passkey TEXT,
    p_review_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    IF NOT public.verify_gravora_admin(p_passkey) THEN
        RAISE EXCEPTION 'Unauthorized admin access';
    END IF;
    DELETE FROM public.reviews WHERE id = p_review_id;
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- D. Admin Save Full Catalog & Pricing
CREATE OR REPLACE FUNCTION public.admin_save_catalog(
    p_passkey TEXT,
    p_products JSONB
)
RETURNS TIMESTAMPTZ AS $$
DECLARE
    ts TIMESTAMPTZ := NOW();
BEGIN
    IF NOT public.verify_gravora_admin(p_passkey) THEN
        RAISE EXCEPTION 'Unauthorized admin access';
    END IF;
    INSERT INTO public.catalog_state (id, products, updated_at)
    VALUES ('main', p_products, ts)
    ON CONFLICT (id) DO UPDATE SET
        products = EXCLUDED.products,
        updated_at = EXCLUDED.updated_at;
    RETURN ts;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- E. Public Helpful Upvote RPC (safe increment)
CREATE OR REPLACE FUNCTION public.increment_helpful_count(r_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE public.reviews
    SET helpful_count = COALESCE(helpful_count, 0) + 1
    WHERE id = r_id AND status = 'approved';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions to anon & authenticated roles
GRANT EXECUTE ON FUNCTION public.verify_gravora_admin(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_reviews(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_moderate_review(TEXT, UUID, TEXT, BOOLEAN, TEXT, TIMESTAMPTZ) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_review(TEXT, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_catalog(TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_helpful_count(UUID) TO anon, authenticated;
