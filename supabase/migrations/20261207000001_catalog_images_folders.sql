-- ==============================================================================
-- GRAVORA — CATALOG IMAGES FOLDER-SCOPED STORAGE POLICIES (2026-12-07)
-- Idempotent migration. Leaves review-photos policies completely untouched.
-- Bucket catalog-images:
--   - Public read (anon, authenticated)
--   - Insert / Update / Delete only for users in public.gravora_admins,
--     and only under the catalog/ folder prefix.
-- ==============================================================================

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'catalog-images',
  'catalog-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS catalog_images_public_read ON storage.objects;
DROP POLICY IF EXISTS catalog_images_admin_manage ON storage.objects;
DROP POLICY IF EXISTS catalog_images_admin_insert ON storage.objects;
DROP POLICY IF EXISTS catalog_images_admin_update ON storage.objects;
DROP POLICY IF EXISTS catalog_images_admin_delete ON storage.objects;

CREATE POLICY catalog_images_public_read
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'catalog-images');

CREATE POLICY catalog_images_admin_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'catalog-images'
    AND name LIKE 'catalog/%'
    AND (SELECT private.is_gravora_admin())
  );

CREATE POLICY catalog_images_admin_update
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'catalog-images'
    AND name LIKE 'catalog/%'
    AND (SELECT private.is_gravora_admin())
  )
  WITH CHECK (
    bucket_id = 'catalog-images'
    AND name LIKE 'catalog/%'
    AND (SELECT private.is_gravora_admin())
  );

CREATE POLICY catalog_images_admin_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'catalog-images'
    AND name LIKE 'catalog/%'
    AND (SELECT private.is_gravora_admin())
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
