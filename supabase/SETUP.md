# Gravora — Supabase Database & Storage Setup

Run these SQL scripts in your Supabase Dashboard SQL Editor (`https://supabase.com/dashboard/project/ahwksfanhoobmhmxrvqq/sql/new`):

## 1. Core Schema, RLS & Storage Policies
Apply the latest migration file in `supabase/migrations/`:
1. Open `supabase/migrations/20261202073545_...sql` (or `supabase/schema.sql`).
2. Paste into the Supabase SQL Editor and click **Run**.
3. Verify that Row Level Security (RLS) is enabled on `reviews`, `catalog_state`, `gravora_admins`, `product_presets`, `order_requests`, and `custom_requests`:
   - **Public (`anon`)**: can `SELECT` only `status = 'approved'` reviews, `INSERT` only `status = 'pending'` reviews, and `SELECT` `catalog_state`.
   - **Admins (`gravora_admins` allowlist)**: authenticated users listed in `public.gravora_admins` can read/write `catalog_state`, `reviews`, `product_presets`, `order_requests`, and `custom_requests`.

## 2. Clean Up Pre-Launch Test Reviews
1. Open `supabase/cleanup_test_reviews.sql`.
2. Run it in the Supabase SQL Editor to back up and delete all test/dummy review rows (including `"tesing review"`, `"review testing"`, and `"handsome hai"` entries).
3. Also clear any test photos inside the `review-photos` storage bucket via **Storage → review-photos** in the Supabase Dashboard.

## 3. Add Your Admin Account
1. Create your user in **Authentication → Users** (email + strong password).
2. Insert that user's `id` into `public.gravora_admins`:
   ```sql
   INSERT INTO public.gravora_admins (user_id)
   SELECT id FROM auth.users WHERE email = 'your-admin-email@example.com'
   ON CONFLICT DO NOTHING;
   ```
