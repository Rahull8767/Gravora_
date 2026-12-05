-- ==============================================================================
-- GRAVORA — STORAGE & RLS HARDENING MIGRATION (2026-12-05)
-- Safe, idempotent migration: preserves all existing rows and storage objects.
-- Fixes:
--   1. Allow review photo uploads for any valid product ID format (GRV-001, GRV-1000, etc.)
--      instead of restricting to exactly 3 digits.
--   2. Harden get_order_status() search_path and privileges.
-- ==============================================================================

BEGIN;

DROP POLICY IF EXISTS review_photos_public_upload ON storage.objects;
CREATE POLICY review_photos_public_upload
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (
    bucket_id = 'review-photos'
    AND name ~ '^GRV-[A-Za-z0-9_-]{2,40}/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$'
    AND name ~* '[.](jpg|jpeg|png|webp)$'
  );

CREATE OR REPLACE FUNCTION public.get_order_status(ref_code TEXT)
RETURNS TABLE (
  order_ref TEXT,
  status TEXT,
  city TEXT,
  tracking_link TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT o.order_ref, o.status, o.city, o.tracking_link, o.created_at, o.updated_at
  FROM public.order_requests AS o
  WHERE UPPER(o.order_ref) = UPPER(TRIM(ref_code))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_order_status(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_status(TEXT) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
