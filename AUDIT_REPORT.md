# GRAVORA — Autonomous Engineering Audit & Issue Register

**Audit Date:** 2026-12-05  
**Branch:** `audit-production-readiness` (branched from `main` @ `2009c1f`)  
**Target Deployment:** `https://rahull8767.github.io/Gravora_/`

---

## Severity Classification
- **P0:** Critical security, data loss, or application-breaking issue
- **P1:** Major purchasing, pricing, cart, checkout, or functional issue
- **P2:** Moderate functional, delivery, or usability issue
- **P3:** Minor visual, responsive, or accessibility issue
- **P4:** Optimization, maintainability, or QA automation improvement

---

## Issue Register

| ID | Title | Affected Feature / Page | Severity | Root Cause | Affected Files | Status |
|---|---|---|---|---|---|---|
| **GRV-AUD-001** | DOM XSS in live header search dropdown | Global Header Search | **P0** | Raw `query` and unescaped `p.name` / `p.category` / `p.material` interpolated into `dropdown.innerHTML` | `js/app.js` | **Fixed & Verified** |
| **GRV-AUD-002** | Unescaped HTML interpolation in Wishlist drawer | Wishlist Drawer | **P0** | `p.name`, `p.material`, `p.slug` interpolated unescaped into `container.innerHTML` | `js/wishlist.js` | **Fixed & Verified** |
| **GRV-AUD-003** | Review photo storage regex rejects valid product IDs | Supabase Storage RLS (`review-photos`) | **P0** | Policy `name ~ '^GRV-[0-9]{3}/...'` blocks 4-digit or custom product IDs created in Admin (`GRV-1000`, etc.) | `supabase/migrations/20261205000001_storage_and_rls_hardening.sql` | **Migration Created (Apply in Supabase)** |
| **GRV-AUD-004** | Persistent `localStorage` storage of customer PII | Checkout (`checkout.html`) | **P1** | `saveCustomerDetails()` persists name, phone, house/street address in `localStorage` instead of `sessionStorage` / opt-out | `js/checkout.js` | **Fixed & Verified** |
| **GRV-AUD-005** | Inconsistent starting price engine across modules | Homepage, Search, Wishlist, Cards | **P1** | `js/supabase-config.js` `GravoraPricing.getStartingPrice` ignores `assemblyConfig.diyPrice`; `js/app.js` search & `js/wishlist.js` display raw `p.price` | `js/supabase-config.js`, `js/app.js`, `js/wishlist.js` | **Fixed & Verified** |
| **GRV-AUD-006** | Single-product WhatsApp order ignores assembly & option groups | `GravoraApp.orderProductOnWhatsApp` | **P1** | Calculates `(product.price || 0) + variantOffset` instead of `GravoraConfigurator.calculatePricing()` | `js/app.js` | **Fixed & Verified** |
| **GRV-AUD-007** | Nagpur district PINs misclassified as Next-Day Nagpur City | Delivery Engine (`js/delivery.js`) | **P1** | `NAGPUR_CITY_PINS` includes `441xxx` rural district PINs and `isNagpurPin` auto-accepts all `440`/`441` PINs when district contains "nagpur" | `js/delivery.js` | **Fixed & Verified** |
| **GRV-AUD-008** | IST date-shift bug in `addWorkingDays()` holiday check | Delivery Engine (`js/delivery.js`) | **P2** | `current.toISOString().slice(0, 10)` converts IST `Date` to UTC, shifting dates back by 1 day before 05:30 IST | `js/delivery.js` | **Fixed & Verified** |
| **GRV-AUD-009** | Race condition on rapid PIN code lookups | Delivery Engine (`js/delivery.js`) | **P2** | `attachPinChecker` lacks a request sequence token, allowing slower earlier API responses to overwrite newer PIN inputs | `js/delivery.js` | **Fixed & Verified** |
| **GRV-AUD-010** | Selector injection / SyntaxError on catalog `?cat=` / `?mat=` / `?family=` | Catalog Page (`products/index.html`) | **P2** | Unescaped query params passed into `document.querySelector(...)` template string | `generate_site.py`, `products/index.html` | **Fixed & Verified** |
| **GRV-AUD-011** | `GravoraDelivery` PIN checker ignores assembly/personalization extra prep days | PDP & Checkout Delivery | **P2** | `calculateDeliveryEstimate` only accepts boolean `isMadeToOrder` instead of numeric `extraPrepDays` | `js/delivery.js`, `js/checkout.js` | **Fixed & Verified** |
| **GRV-AUD-012** | Admin `reviews.html` & `admin/index.html` SEO/indexing & cache-control | Admin & Checkout Pages | **P3** | Ensure `<meta name="robots" content="noindex, nofollow">` is present on `admin/index.html`, `admin/reviews.html`, and `checkout.html` | `checkout.html` | **Fixed & Verified** |
| **GRV-AUD-013** | Accessibility: modal focus trapping & `aria-live` polish | Toast Notifications | **P3** | Toast container should expose `role="status"` and `aria-live="polite"` | `js/app.js` | **Fixed & Verified** |
| **GRV-AUD-014** | Unified repeatable QA command & GitHub Actions CI check | DevOps / QA Automation | **P4** | No single command or CI workflow runs all Python + Node unit/integration/security/SEO/link tests on push/PR | `run_qa.py`, `.github/workflows/qa.yml`, `QA_GUIDE.md` | **Fixed & Verified** |

---

*Note: All previously reported V3 issues (PDP `.pdp-gallery-col` flex collapse, `3d-toy-truck` filtering, cart price synchronization with explicit confirmation, DIY vs Assembled media separation, simplified PDP & Cart Drawer CTAs, and conditional assembly instructions) were resolved in commit `2009c1f` and will be re-verified in the final regression suite.*
