/**
 * GRAVORA — PRODUCTION AUDIT & REGRESSION TEST SUITE
 * Covers GRV-AUD-001 through GRV-AUD-013.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

console.log('=== STARTING GRAVORA PRODUCTION AUDIT REGRESSION SUITE ===\n');

// 1. Secret & Credential Scan (GRV-AUD / Part L)
const publicFiles = [
  'js/supabase-config.js', 'js/app.js', 'js/cart.js', 'js/checkout.js',
  'js/configurator.js', 'js/delivery.js', 'js/reviews.js', 'js/wishlist.js',
  'admin/admin-reviews.js', 'admin/admin-products.js', 'index.html', 'checkout.html'
];
publicFiles.forEach(f => {
  const txt = read(f);
  assert(!txt.includes('service_role'), `Secret scan failed: service_role found in ${f}`);
  assert(!txt.includes('master_passkey'), `Legacy passkey reference found in ${f}`);
});
console.log('✔ [PASS] 1. No service_role or legacy master_passkey credentials in client/admin code.');

// 2. Search DOM XSS & Wishlist XSS Escaping (GRV-AUD-001, GRV-AUD-002)
const appJs = read('js/app.js');
assert(appJs.includes('escapeHtml: function'), 'js/app.js must define escapeHtml helper');
assert(appJs.includes('const safeQuery = this.escapeHtml(query)'), 'Search dropdown must escape raw query');
assert(appJs.includes('${this.escapeHtml(message)}'), 'showToast must escape message HTML');

const wishlistJs = read('js/wishlist.js');
assert(wishlistJs.includes('esc(p.name)'), 'Wishlist drawer must escape product names');
assert(wishlistJs.includes('GravoraPricing.getPriceLabel'), 'Wishlist drawer must use GravoraPricing.getPriceLabel');
console.log('✔ [PASS] 2. DOM XSS escaping verified in live search, toast notifications, and wishlist drawer.');

// 3. Authoritative Starting Price & WhatsApp Configurator Sync (GRV-AUD-005, GRV-AUD-006)
const supaCfgJs = read('js/supabase-config.js');
assert(supaCfgJs.includes('GravoraConfigurator.getMinPrice'), 'GravoraPricing must delegate to GravoraConfigurator.getMinPrice');
assert(appJs.includes('GravoraConfigurator.calculatePricing'), 'orderProductOnWhatsApp must use GravoraConfigurator.calculatePricing');
console.log('✔ [PASS] 3. Shared authoritative pricing engine verified in GravoraPricing and WhatsApp dispatcher.');

// 4. Delivery Engine: Nagpur City vs District, IST Date Formatting & Prep Days (GRV-AUD-007, 008, 009, 011)
const deliverySandbox = {
  window: {},
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  document: { getElementById: () => null },
  console
};
deliverySandbox.window = deliverySandbox;
vm.runInNewContext(read('js/delivery.js'), deliverySandbox);
const Delivery = deliverySandbox.window.GravoraDelivery;

assert.strictEqual(Delivery.isNagpurPin('440001'), true, '440001 must be eligible Nagpur city PIN');
assert.strictEqual(Delivery.isNagpurPin('440037'), true, '440037 must be eligible Nagpur city PIN');
assert.strictEqual(Delivery.isNagpurPin('441202'), false, '441202 (Kamptee / Nagpur District) must NOT be treated as Nagpur city next-day');
assert.strictEqual(Delivery.isNagpurPin('441108'), false, '441108 (Rural Nagpur District) must NOT be treated as Nagpur city next-day');

const nagpurEst = Delivery.calculateDeliveryEstimate({ isNagpur: true, city: 'Nagpur', state: 'Maharashtra' }, 0);
assert(nagpurEst.headline.includes('Tomorrow'), 'Nagpur city with 0 extra prep days must show Delivery by Tomorrow');
const nagpurPrepEst = Delivery.calculateDeliveryEstimate({ isNagpur: true, city: 'Nagpur', state: 'Maharashtra' }, 2);
assert(nagpurPrepEst.headline.includes('3 Days'), 'Nagpur city with 2 extra prep days must account for prep time');

const deliverySrc = read('js/delivery.js');
assert(deliverySrc.includes('formatLocalYmd'), 'addWorkingDays must use local IST date formatting instead of UTC toISOString');
assert(deliverySrc.includes('activeLookupSeq'), 'attachPinChecker must guard against race conditions using activeLookupSeq');
console.log('✔ [PASS] 4. Delivery engine Nagpur city vs district, IST date formatting, prep days, and race guard verified.');

// 5. Checkout Privacy & SEO Meta (GRV-AUD-004, GRV-AUD-012)
const checkoutJs = read('js/checkout.js');
assert(checkoutJs.includes('sessionStorage.setItem(CUSTOMER_DETAILS_KEY'), 'Customer address/contact draft must use sessionStorage instead of persistent localStorage');
assert(checkoutJs.includes('localStorage.removeItem(CUSTOMER_DETAILS_KEY)'), 'Legacy localStorage PII must be cleared');

const checkoutHtml = read('checkout.html');
assert(checkoutHtml.includes('name="robots" content="noindex, nofollow"'), 'checkout.html must include noindex, nofollow');
assert(read('admin/index.html').includes('name="robots" content="noindex, nofollow"'), 'admin/index.html must include noindex, nofollow');
console.log('✔ [PASS] 5. Checkout PII sessionStorage isolation and noindex meta tags verified.');

// 6. Catalog Selector Injection Fix & Storage Migration (GRV-AUD-003, GRV-AUD-010)
const catalogHtml = read('products/index.html');
assert(!catalogHtml.includes('input[name="category"][value="${catParam}"]'), 'Catalog page must not interpolate raw query params into querySelector');

const migSql = read('supabase/migrations/20261205000001_storage_and_rls_hardening.sql');
assert(migSql.includes('GRV-[A-Za-z0-9_-]{2,40}'), 'Storage upload policy must support multi-digit & custom GRV-* product IDs');
assert(migSql.includes('SET search_path = \'\''), 'SECURITY DEFINER get_order_status must lock search_path');
console.log('✔ [PASS] 6. Catalog querySelector safety and Supabase storage/RPC hardening migration verified.');

// 7. Publication States, Draft Keychain Hygiene, Placeholders & CI Gate
const catalogSyncJs = read('js/catalog-sync.js');
assert(!catalogSyncJs.includes('3d-toy-truck'), 'catalog-sync.js must NOT contain hardcoded slug exclusions');
assert(!catalogSyncJs.includes('GravoraCart.render ==='), 'catalog-sync.js must NOT check obsolete GravoraCart.render()');
assert(catalogSyncJs.includes('GravoraCart.renderDrawer'), 'catalog-sync.js must refresh GravoraCart.renderDrawer()');
assert(catalogSyncJs.includes('isProductPublishable'), 'catalog-sync.js must enforce isProductPublishable()');

const configuratorJs = read('js/configurator.js');
assert(!configuratorJs.includes('3d-toy-truck'), 'configurator.js must NOT contain hardcoded slug exclusions');

const prodJson = JSON.parse(read('data/products.json'));
['GRV-021', 'GRV-022', 'GRV-023', 'GRV-024'].forEach(id => {
  const p = prodJson.products.find(x => x.id === id);
  assert(p && p.status === 'draft' && p.publishStatus === 'draft', `${id} must remain draft`);
  assert(Array.isArray(p.images) && p.images.length === 0, `${id} must not hold unrelated placeholder images while draft`);
});

['index.html', 'policies/terms/index.html', 'contact/index.html', 'js/supabase-config.js'].forEach(f => {
  assert(!read(f).includes('OWNER TO FILL'), `Customer-facing file ${f} must NOT contain [OWNER TO FILL] placeholders`);
});

assert(!checkoutHtml.includes('onsubmit='), 'checkout.html must not attach duplicate inline onsubmit alongside addEventListener');
assert(!checkoutHtml.includes('id="co_rememberDetails" checked'), 'co_rememberDetails must be opt-in (unchecked by default)');
assert(checkoutJs.includes('isSubmittingWhatsApp'), 'checkout.js must guard against duplicate rapid WhatsApp clicks');
assert(deliverySrc.includes('PIN_CACHE_TTL_MS') && deliverySrc.includes('activeFetchController'), 'delivery.js must enforce cache expiry and AbortController');

const pagesYml = read('.github/workflows/pages.yml');
assert(pagesYml.includes('needs: qa') && pagesYml.includes('python run_qa.py'), 'pages.yml deployment must depend on passing QA checks');
console.log('✔ [PASS] 7. Publication states, draft keychain hygiene, placeholder removal, checkout/delivery hardening, and CI gate verified.');

console.log('\n=== ALL 7 PRODUCTION AUDIT REGRESSION SUITES PASSED! ===');
