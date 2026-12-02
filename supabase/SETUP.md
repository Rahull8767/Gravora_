# Gravora Supabase setup

## Apply the database fix

The migration is [20261202073545_gravora_review_admin_security_and_storage.sql](migrations/20261202073545_gravora_review_admin_security_and_storage.sql). Run the complete file in the Supabase SQL Editor for project `ahwksfanhoobmhmxrvqq`.

Before applying it, take a normal Supabase database backup. The migration also keeps private JSON snapshots of existing review rows and catalog rows in:

- `private.gravora_reviews_backup_20261202`
- `private.gravora_catalog_state_backup_20261202`

Those tables are not exposed to the API roles. The migration preserves review rows and Storage objects, normalizes review-photo references to bucket paths, makes `review-photos` private, and creates a separate public `catalog-images` bucket. It removes the compromised passkey record and retires the old passkey RPCs.

The migration uses a transaction and is safe to re-run. It has not been applied to the hosted project from this workspace.

## Create an administrator

1. In Supabase Authentication, create or invite an administrator using an individual email and password. Disable public sign-ups so visitors cannot create admin-capable accounts.
2. Copy that Auth user’s UUID from the Authentication user list.
3. Add the UUID to the allowlist in the SQL Editor:

```sql
INSERT INTO public.gravora_admins (user_id)
VALUES ('<AUTH_USER_UUID>'::uuid)
ON CONFLICT (user_id) DO NOTHING;
```

Only allowlisted Auth users can read pending reviews, moderate reviews, manage the catalog, or access pending customer photos. The dashboard is `/admin/index.html`.

## Verify the database without exposing customer details

Run these checks in the SQL Editor after applying the migration and adding the administrator:

```sql
SELECT status, count(*)
FROM public.reviews
GROUP BY status
ORDER BY status;

SELECT id, jsonb_array_length(products) AS product_count, updated_at
FROM public.catalog_state
ORDER BY id;

SELECT id, public, file_size_limit
FROM storage.buckets
WHERE id IN ('review-photos', 'catalog-images')
ORDER BY id;

SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('reviews', 'catalog_state', 'gravora_admins')
ORDER BY c.relname;

SELECT p.proname AS remaining_legacy_passkey_rpc
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'verify_gravora_admin',
    'admin_get_reviews',
    'admin_moderate_review',
    'admin_delete_review',
    'admin_save_catalog'
  );
```

The final query should return no rows. `review-photos` should show `public = false`; `catalog-images` should show `public = true`.

## Browser key and Auth settings

`js/supabase-config.js` contains the Supabase publishable key, which is intended for browser use with RLS. Do not put a service-role or secret key in the website. Admin access is Supabase Auth plus membership in `public.gravora_admins`; the database policies enforce that membership for every administrative write. The Auth session stays in page memory and is not saved in localStorage or sessionStorage, so an administrator signs in again after refreshing the admin page.

The previously exposed master passkey should be considered compromised. The migration deletes its database entry; do not reuse it as an Auth password. Set a new unique password for each authorized Auth user.

## Current verification limits

This workspace has no Supabase management credentials and Docker is unavailable, so the hosted migration, controlled review approval, independent-browser checks, and visual mobile/desktop checks could not be executed here. The project was inspected read-only: its public API exposes the `reviews` and `catalog_state` tables, and the old passkey review RPC returned two pending rows when called with the repository’s exposed credential. No hosted data was changed during that inspection.

The repository also cannot read customer-local browser storage, so it does not import unverified local-only reviews. Existing database reviews and Storage objects are retained by the migration.
