# GRAVORA — Database Setup & Migration Guide

## Existing Migrations (Execution Order)
1. `supabase/migrations/20261202073545_gravora_review_admin_security_and_storage.sql` — Creates `reviews`, `catalog_state`, `gravora_admins`, `private.is_gravora_admin()`, RLS policies, `increment_helpful_count`, and private `review-photos` / public `catalog-images` storage buckets.
2. `supabase/migrations/20261204000001_presets_orders_requests.sql` — Creates `product_presets`, `order_requests`, `custom_requests`, and `get_order_status(ref_code)`.
3. `supabase/migrations/20261205000001_storage_and_rls_hardening.sql` — *(New)* Updates `review_photos_public_upload` regex to support multi-digit/custom `GRV-*` product IDs and hardens `get_order_status()` `search_path`.

## How to Apply Pending Migration
1. Open the Supabase SQL Editor for project `ahwksfanhoobmhmxrvqq`.
2. Paste and run `supabase/migrations/20261205000001_storage_and_rls_hardening.sql`.
3. Verify with:
   ```sql
   SELECT policyname FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'review_photos_public_upload';
   ```
4. **Rollback:** Restore the previous `review_photos_public_upload` policy from `20261202073545_gravora_review_admin_security_and_storage.sql` if needed.
