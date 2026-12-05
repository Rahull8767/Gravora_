# GRAVORA — Production Deployment Checklist

1. **Pre-Deploy Automated QA:**
   - Run `python generate_site.py; python swap_webp.py` if catalog or templates changed.
   - Run `python run_qa.py` and confirm **ALL 9 QA SUITES PASSED CLEANLY**.
2. **Supabase & Admin:**
   - Apply `supabase/migrations/20261205000001_storage_and_rls_hardening.sql` in Supabase SQL Editor.
   - Open `/admin/`, sign in with your Supabase Admin account, and delete/draft the test `3d-toy-truck` product if it still exists in `catalog_state`.
   - Upload dedicated DIY flat-pack photos for 3D kits if desired (until then, the storefront displays the flat-pack SVG placeholder).
3. **GitHub Pages Verification (`https://rahull8767.github.io/Gravora_/`):**
   - Hard-refresh (`Ctrl+Shift+R`) to confirm `v=20261204_v25` assets load.
   - Verify Vintage Roadster PDP main image renders, DIY vs Fully Assembled cards & conditional info switch cleanly, Cart Drawer shows `Proceed to Checkout →`, and Nagpur vs Outside-Nagpur PINs compute accurate delivery estimates.
