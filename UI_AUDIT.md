# GRAVORA — UI / UX & Technical Audit (`Job 2`)

**Target Viewports:** Mobile (`390×844`) and Desktop (`1280×800`)  
**Brand Palette Preserved:** Warm Ivory `#F7F3EB`, Walnut Brown `#754416`, Charcoal `#29241F`, Muted Brass `#B58A4A`

---

## Findings & Actions

| Page / Area | Problem | Why It Matters | Fix | Effort | Priority | Status |
|---|---|---|---|---|---|---|
| **Admin Orders (`admin/admin-orders.js`)** | Unescaped customer name, city, PIN, tracking link, notes, and custom design idea in `innerHTML` | Stored XSS risk if a customer submits HTML/JS in checkout or custom design form | Added `escapeHtml()` across all rendered order and custom-request fields + `aria-label`s | S | **P1** | **Fixed** |
| **Product Cards (Mobile `css/styles.css`)** | `.wishlist-toggle` was `26×26px` on mobile and `.qty-btn` was `36×36px` | Below WCAG 2.2 `44×44px` minimum touch target; hard to tap accurately on phones | Increased `.qty-btn` to `44×44px` and `.wishlist-toggle` to `34×34px` with `44×44px` `::after` hit area | S | **P2** | **Fixed** |
| **Product Images (All Pages)** | Product photos stored in repo (`161.77 MB` total) without Supabase CDN preconnect | Slow repo clones and un-cached large assets | Created `js/images.js` (`GravoraImages`), `scripts/migrate_images_to_supabase.py`, `preconnect` to Supabase host | M | **P1** | **Implemented (Awaiting `--apply`)** |
| **Test Uploads (`assets/uploads/`)** | `1796020709418_Rengoku.jpg` and `security_test_photo.jpg` present in repo | Non-product test images must not ship on a live store | Deleted both test files from `assets/uploads/` | S | **P1** | **Fixed** |
| **Catalog Drafts (`GRV-021`..`024`)** | Draft keychains held unrelated walnut/puppy placeholder photos | Risk of misleading product photography if accidentally published | Cleared placeholder photos on draft keychains; kept `draft` until real photos & prices exist | S | **P1** | **Fixed** |
| **Checkout Form (`checkout.html`, `js/checkout.js`)** | Duplicate `onsubmit` + `onclick`, default-checked PII opt-in, duplicate PIN `fetch` | Double validation, unwanted PII persistence, race conditions | Single `type="submit"` handler, opt-in `co_rememberDetails`, centralized `GravoraDelivery` lookup | S | **P1** | **Fixed** |
| **Catalog Sync (`js/catalog-sync.js`)** | Checked `GravoraCart.render` (non-existent) instead of `renderDrawer()` / `updateBadges()` | Cart badge & drawer failed to refresh after live catalog sync | Fixed method names and added `GravoraWishlist` refresh + filter count refresh | S | **P2** | **Fixed** |
| **Product Photography (AI vs Real)** | 3D Wooden Roadster, Motorcycle, Dinosaur, Stag, and several decor renders are AI/studio concept renders | Customers on Instagram expect authentic workshop photos over time | Flagged for owner photography replacement in `/admin/` | L | **P2** | **Needs approval** |
| **Admin Real-Time E2E / Lighthouse** | Lighthouse CLI / Playwright headless Chromium not installed in local sandbox | Live 4G Lighthouse LCP/CLS numbers require browser execution | Run `npx lighthouse` against live GitHub Pages URL after deploy | S | **P2** | **Needs approval / Post-deploy** |

---

### Lighthouse Measurements
- *Note:* Headless Chromium / Lighthouse CLI is not available in this local sandbox, so live Lighthouse numeric scores (`Performance`, `Accessibility`, `Best Practices`, `SEO`, `LCP`, `CLS`) could not be measured here and are left unrecorded rather than fabricated.
