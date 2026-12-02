-- Gravora review persistence and admin security hardening.
-- Safe to apply more than once. Existing review rows and Storage objects are retained.

BEGIN;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL,
  customer_name text NOT NULL,
  city text,
  variant text,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  headline text,
  comment text,
  photo_urls text[] NOT NULL DEFAULT '{}'::text[],
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_verified_purchase boolean NOT NULL DEFAULT false,
  admin_reply text,
  admin_reply_at timestamptz,
  helpful_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  rejected_at timestamptz
);

-- Fill schema gaps without replacing existing columns or rows.
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid();
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS product_id text;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS customer_name text;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS variant text;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS rating smallint;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS headline text;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS comment text;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS photo_urls text[] DEFAULT '{}'::text[];
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS is_verified_purchase boolean DEFAULT false;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS admin_reply text;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS admin_reply_at timestamptz;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS helpful_count integer DEFAULT 0;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS approved_at timestamptz;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS rejected_at timestamptz;

-- Snapshot the original review rows in a non-exposed schema before data normalization.
CREATE TABLE IF NOT EXISTS private.gravora_reviews_backup_20261202 (
  review_id text PRIMARY KEY,
  row_data jsonb NOT NULL,
  backed_up_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE private.gravora_reviews_backup_20261202 FROM PUBLIC, anon, authenticated;
INSERT INTO private.gravora_reviews_backup_20261202 (review_id, row_data)
SELECT r.id::text, to_jsonb(r)
FROM public.reviews AS r
ON CONFLICT (review_id) DO NOTHING;

-- Drop legacy update security trigger before normalizing existing rows
DROP TRIGGER IF EXISTS enforce_review_update_security ON public.reviews;

UPDATE public.reviews SET photo_urls = '{}'::text[] WHERE photo_urls IS NULL;
UPDATE public.reviews SET helpful_count = 0 WHERE helpful_count IS NULL;
UPDATE public.reviews SET is_verified_purchase = false WHERE is_verified_purchase IS NULL;
UPDATE public.reviews SET status = 'pending' WHERE status IS NULL;
UPDATE public.reviews
SET approved_at = COALESCE(approved_at, updated_at, created_at, now())
WHERE status = 'approved' AND approved_at IS NULL;
UPDATE public.reviews
SET rejected_at = COALESCE(rejected_at, updated_at, created_at, now())
WHERE status = 'rejected' AND rejected_at IS NULL;

ALTER TABLE public.reviews ALTER COLUMN photo_urls SET DEFAULT '{}'::text[];
ALTER TABLE public.reviews ALTER COLUMN photo_urls SET NOT NULL;
ALTER TABLE public.reviews ALTER COLUMN helpful_count SET DEFAULT 0;
ALTER TABLE public.reviews ALTER COLUMN helpful_count SET NOT NULL;
ALTER TABLE public.reviews ALTER COLUMN is_verified_purchase SET DEFAULT false;
ALTER TABLE public.reviews ALTER COLUMN is_verified_purchase SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_id_unique ON public.reviews (id);
CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON public.reviews (product_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_status_created ON public.reviews (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_product_rating ON public.reviews (product_id, rating) WHERE status = 'approved';

-- New photo references use bucket-relative object paths, allowing signed delivery
-- only after the parent review is approved or the caller is an authorized admin.
UPDATE public.reviews AS r
SET photo_urls = ARRAY(
  SELECT split_part(regexp_replace(
    photo_path,
    '^https?://[^/]+/storage/v1/object/(public|authenticated|sign)/review-photos/',
    ''
  ), '?', 1)
  FROM unnest(r.photo_urls) WITH ORDINALITY AS photos(photo_path, photo_order)
  ORDER BY photo_order
)
WHERE EXISTS (
  SELECT 1
  FROM unnest(r.photo_urls) AS existing(photo_path)
  WHERE existing.photo_path ~* '^https?://[^/]+/storage/v1/object/(public|authenticated|sign)/review-photos/'
);

CREATE TABLE IF NOT EXISTS public.catalog_state (
  id text PRIMARY KEY DEFAULT 'main',
  products jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Preserve the existing catalog row before adding or changing catalog columns.
CREATE TABLE IF NOT EXISTS private.gravora_catalog_state_backup_20261202 (
  catalog_row_id text PRIMARY KEY,
  row_data jsonb NOT NULL,
  backed_up_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE private.gravora_catalog_state_backup_20261202 FROM PUBLIC, anon, authenticated;
INSERT INTO private.gravora_catalog_state_backup_20261202 (catalog_row_id, row_data)
SELECT COALESCE(to_jsonb(c)->>'id', c.ctid::text), to_jsonb(c)
FROM public.catalog_state AS c
ON CONFLICT (catalog_row_id) DO NOTHING;

ALTER TABLE public.catalog_state ADD COLUMN IF NOT EXISTS products jsonb;
ALTER TABLE public.catalog_state ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE TABLE IF NOT EXISTS public.gravora_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gravora_admins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.is_gravora_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.gravora_admins AS admins
    WHERE admins.user_id = (SELECT auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION private.is_gravora_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_gravora_admin() TO authenticated;

-- Remove all old passkey-based and broadly permissive policies on these tables.
DO $$
DECLARE
  policy_row record;
BEGIN
  FOR policy_row IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('reviews', 'catalog_state', 'gravora_admins')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I',
      policy_row.policyname, policy_row.schemaname, policy_row.tablename);
  END LOOP;
END;
$$;

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY reviews_public_read_approved
  ON public.reviews FOR SELECT TO anon, authenticated
  USING (status = 'approved');
CREATE POLICY reviews_public_submit_pending
  ON public.reviews FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND is_verified_purchase = false
    AND admin_reply IS NULL
    AND admin_reply_at IS NULL
    AND approved_at IS NULL
    AND rejected_at IS NULL
  );
CREATE POLICY reviews_admin_read_all
  ON public.reviews FOR SELECT TO authenticated
  USING ((SELECT private.is_gravora_admin()));
CREATE POLICY reviews_admin_insert
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_gravora_admin()));
CREATE POLICY reviews_admin_update
  ON public.reviews FOR UPDATE TO authenticated
  USING ((SELECT private.is_gravora_admin()))
  WITH CHECK ((SELECT private.is_gravora_admin()));
CREATE POLICY reviews_admin_delete
  ON public.reviews FOR DELETE TO authenticated
  USING ((SELECT private.is_gravora_admin()));

CREATE POLICY gravora_admins_read_self
  ON public.gravora_admins FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY catalog_public_read
  ON public.catalog_state FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY catalog_admin_write
  ON public.catalog_state FOR ALL TO authenticated
  USING ((SELECT private.is_gravora_admin()))
  WITH CHECK ((SELECT private.is_gravora_admin()));

REVOKE ALL ON TABLE public.reviews FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.reviews TO anon, authenticated;
GRANT INSERT (product_id, customer_name, city, variant, rating, headline, comment, photo_urls)
  ON TABLE public.reviews TO anon, authenticated;
GRANT UPDATE, DELETE ON TABLE public.reviews TO authenticated;
REVOKE ALL ON TABLE public.catalog_state FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.catalog_state TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.catalog_state TO authenticated;
REVOKE ALL ON TABLE public.gravora_admins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.gravora_admins TO authenticated;

-- Retire the exposed master-passkey mechanism and its SECURITY DEFINER RPCs.
DROP FUNCTION IF EXISTS public.admin_get_reviews(text);
DROP FUNCTION IF EXISTS public.admin_moderate_review(text, uuid, text, boolean, text, timestamptz);
DROP FUNCTION IF EXISTS public.admin_delete_review(text, uuid);
DROP FUNCTION IF EXISTS public.admin_save_catalog(text, jsonb);
DROP FUNCTION IF EXISTS public.verify_gravora_admin(text);

DO $$
BEGIN
  IF to_regclass('public.admin_config') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.admin_config WHERE key = ''master_passkey''';
    EXECUTE 'ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY';
    EXECUTE 'REVOKE ALL ON TABLE public.admin_config FROM PUBLIC, anon, authenticated';
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS enforce_review_update_security ON public.reviews;
DROP FUNCTION IF EXISTS public.restrict_review_updates();

CREATE OR REPLACE FUNCTION public.handle_review_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.status = 'approved' THEN
    NEW.approved_at := CASE
      WHEN TG_OP = 'UPDATE' AND OLD.status = 'approved' THEN COALESCE(OLD.approved_at, now())
      ELSE now()
    END;
    NEW.rejected_at := NULL;
  ELSIF NEW.status = 'rejected' THEN
    NEW.rejected_at := CASE
      WHEN TG_OP = 'UPDATE' AND OLD.status = 'rejected' THEN COALESCE(OLD.rejected_at, now())
      ELSE now()
    END;
    NEW.approved_at := NULL;
  ELSE
    NEW.approved_at := NULL;
    NEW.rejected_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS set_reviews_updated_at ON public.reviews;
CREATE TRIGGER set_reviews_updated_at
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.handle_review_updated_at();
REVOKE ALL ON FUNCTION public.handle_review_updated_at() FROM PUBLIC, anon, authenticated;

-- Helpful votes remain public only through a narrow atomic increment.
-- The legacy function returned void; drop it before changing its return type.
DROP FUNCTION IF EXISTS public.increment_helpful_count(uuid);
CREATE OR REPLACE FUNCTION public.increment_helpful_count(r_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  changed_rows integer;
BEGIN
  UPDATE public.reviews
  SET helpful_count = COALESCE(helpful_count, 0) + 1
  WHERE id = r_id AND status = 'approved';
  GET DIAGNOSTICS changed_rows = ROW_COUNT;
  RETURN changed_rows = 1;
END;
$$;
REVOKE ALL ON FUNCTION public.increment_helpful_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_helpful_count(uuid) TO anon, authenticated;

-- Keep customer photos in a private bucket. Existing objects are retained.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('review-photos', 'review-photos', false, 5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Catalog imagery is public storefront content and uses a separate bucket.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('catalog-images', 'catalog-images', true, 5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DO $$
DECLARE
  policy_row record;
BEGIN
  FOR policy_row IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND (
        (COALESCE(qual, '') || ' ' || COALESCE(with_check, '')) ILIKE '%review-photos%'
        OR (COALESCE(qual, '') || ' ' || COALESCE(with_check, '')) ILIKE '%catalog-images%'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', policy_row.policyname);
  END LOOP;
END;
$$;

CREATE POLICY review_photos_read_approved
  ON storage.objects FOR SELECT TO anon
  USING (
    bucket_id = 'review-photos'
    AND EXISTS (
      SELECT 1 FROM public.reviews AS reviews
      WHERE reviews.status = 'approved'
        AND storage.objects.name = ANY(reviews.photo_urls)
    )
  );
CREATE POLICY review_photos_read_authenticated
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'review-photos'
    AND (
      (SELECT private.is_gravora_admin())
      OR EXISTS (
        SELECT 1 FROM public.reviews AS reviews
        WHERE reviews.status = 'approved'
          AND storage.objects.name = ANY(reviews.photo_urls)
      )
    )
  );
CREATE POLICY review_photos_public_upload
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (
    bucket_id = 'review-photos'
    AND name ~ '^GRV-[0-9]{3}/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$'
    AND name ~* '[.](jpg|jpeg|png|webp)$'
  );
CREATE POLICY review_photos_admin_manage
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'review-photos' AND (SELECT private.is_gravora_admin()))
  WITH CHECK (bucket_id = 'review-photos' AND (SELECT private.is_gravora_admin()));

CREATE POLICY catalog_images_admin_manage
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'catalog-images' AND (SELECT private.is_gravora_admin()))
  WITH CHECK (bucket_id = 'catalog-images' AND (SELECT private.is_gravora_admin()));

-- Remove old passkey config access; keep unrelated admin_config rows intact.
NOTIFY pgrst, 'reload schema';

COMMIT;
