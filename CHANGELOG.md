# GRAVORA — Changelog

## 2026-12-05 — Autonomous Production Audit & Hardening
- **Security & Privacy:** Fixed DOM XSS in live header search & toasts (`js/app.js`), escaped wishlist HTML (`js/wishlist.js`), fixed catalog querySelector injection (`generate_site.py`), moved checkout customer PII draft from `localStorage` to `sessionStorage` (`js/checkout.js`), added `noindex, nofollow` to `checkout.html`, and added `supabase/migrations/20261205000001_storage_and_rls_hardening.sql`.
- **Pricing & Ordering:** Unified `GravoraPricing.getStartingPrice` (`js/supabase-config.js`) and `GravoraApp.orderProductOnWhatsApp` (`js/app.js`) with `GravoraConfigurator`.
- **Delivery Engine:** Restricted `NAGPUR_CITY_PINS` to Nagpur city `440001–440037` (excluding rural `441xxx` district PINs), fixed UTC date shift in `addWorkingDays()`, added `activeLookupSeq` race-condition guard, and added numeric `extraPrepDays` support (`js/delivery.js`).
- **QA & CI:** Added `test_production_audit.js`, unified `run_qa.py` runner, `.github/workflows/qa.yml`, and project audit/deployment docs.
