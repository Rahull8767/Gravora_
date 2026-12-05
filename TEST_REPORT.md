# GRAVORA — Automated Test Report

**Executed:** 2026-12-05 via `python run_qa.py`  
**Result:** **9 / 9 Automated Suites Passed (0 Failed)**

| Suite | Command | Scope & Key Assertions | Status |
|---|---|---|---|
| Asset, Link & Metadata Suite | `python test_suite.py` | 24 products, 23 HTML files, 10 category cards, WhatsApp number consistency | **PASSED** |
| V3 Architecture Suite | `node test_v3_architecture.js` | V3 schema, `GravoraConfigurator` pricing, cart line isolation, explicit price confirmation, PDP `.pdp-gallery-col`, DIY SVG placeholder, Admin V3 controls | **PASSED (7/7)** |
| Production Audit Regression Suite | `node test_production_audit.js` | Secret scan, search/toast/wishlist XSS escaping, `GravoraPricing` sync, Nagpur city vs district PINs, IST date formatting, `sessionStorage` PII, storage RLS migration | **PASSED (6/6)** |
| E-Commerce User Journeys | `node test_ecommerce_flows.js` | 24 products, WhatsApp order formatting, cart persistence & subtotal, wishlist toggle, PIN validation, cloud-only review state | **PASSED** |
| Audit & Security Suite | `node test_audit_fixes.js` | Breadcrumb URLs, checkout subtotal sync, review variant dropdowns, quantity clamping (1–50), explicit star rating, verified badges, RLS policy checks | **PASSED (31/31)** |
| Variant & Delivery Suite | `node test_variant_delivery.js` | 40 variants across 24 products, Mandir 3-variant image switching, Nagpur vs Delhi timelines, multi-item cart isolation | **PASSED (5/5)** |
| Homepage Reviews Suite | `node test_homepage_reviews.js` | Empty state (0 reviews), DB error retry state, compact cards, expanded review panel, Write a Review modal | **PASSED** |
| Mobile Drawer Suite | `node test_mobile_drawer.js` | 23 HTML files drawer markup, CSS `z-index: 910` & `100dvh`, open/close/Escape/scroll-lock behavior | **PASSED** |
| Cleanup Verification Suite | `node test_cleanup_verification.js` | 0 dummy reviews, no fake marketing claims, no empty `src=""` images | **PASSED** |

### Limitations / External Checks
- Live `dev_server.py` `/api/upload-photo` HTTP test inside `test_audit_fixes.js` was skipped in offline sandbox mode.
- Live Supabase SQL execution for `20261205000001_storage_and_rls_hardening.sql` and live browser visual inspection at 375px–1920px on GitHub Pages remain manual post-deploy verification steps.
