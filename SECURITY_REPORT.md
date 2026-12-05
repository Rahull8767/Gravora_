# GRAVORA — Security Audit Report

## Protections Verified
1. **No Private Credentials in Repo:** Verified zero occurrences of `service_role` or legacy `master_passkey` in client/admin JS and HTML. Only the public Supabase publishable key (`sb_publishable_*`) is used in [js/supabase-config.js](file:///d:/studioProject/Gravora_/js/supabase-config.js).
2. **Admin Authorization:** Admin access requires Supabase Auth sign-in verified against `public.gravora_admins` (`private.is_gravora_admin()`), enforced via PostgreSQL RLS on `reviews`, `catalog_state`, `product_presets`, `order_requests`, `custom_requests`, and `storage.objects`.
3. **DOM XSS Hardening:**
   - Escaped search query, product titles, categories, and materials in [js/app.js](file:///d:/studioProject/Gravora_/js/app.js) (`setupSearch` and `showToast`).
   - Escaped product metadata and slugs in [js/wishlist.js](file:///d:/studioProject/Gravora_/js/wishlist.js) (`renderDrawer`).
   - Replaced raw query parameter `querySelector` interpolation in [generate_site.py](file:///d:/studioProject/Gravora_/generate_site.py) with safe value comparison.
4. **Customer Privacy:** Moved checkout contact/address draft storage in [js/checkout.js](file:///d:/studioProject/Gravora_/js/checkout.js) from persistent `localStorage` to `sessionStorage`, and cleared legacy `localStorage` customer PII keys.
5. **Storage & RPC Hardening:** Created [supabase/migrations/20261205000001_storage_and_rls_hardening.sql](file:///d:/studioProject/Gravora_/supabase/migrations/20261205000001_storage_and_rls_hardening.sql) to harden `public.get_order_status` (`SET search_path = ''`, `REVOKE ALL FROM PUBLIC`) and generalize `review-photos` upload path validation to `GRV-[A-Za-z0-9_-]{2,40}/...`.

## Remaining Risks & Manual Actions
- Apply `supabase/migrations/20261205000001_storage_and_rls_hardening.sql` in the Supabase SQL Editor.
- `order_requests` and `custom_requests` allow anonymous `INSERT` for WhatsApp order logging; monitor Supabase rate limits and enable Cloudflare/Supabase CAPTCHA if spam volume increases.
