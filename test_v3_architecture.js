/**
 * GRAVORA V3 — End-to-End Architecture & Integration Verification Suite
 * Verifies Catalog V3 hierarchy, Configurator pricing/validation, Cart isolation,
 * Checkout flow & WhatsApp formatting, PDP 2-column sticky layout, and Admin V3 controls.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('=== STARTING GRAVORA V3 ARCHITECTURE TEST SUITE ===\n');

const rootDir = __dirname;
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

// ---------------------------------------------------------------------------
// 1. V3 Catalog & Families Data Integrity
// ---------------------------------------------------------------------------
const catalog = JSON.parse(read('data/products.json'));
const products = catalog.products || [];
const families = catalog.families || [];

assert(Array.isArray(families) && families.length >= 4, 'Catalog must define at least 4 product families');
['vehicles', 'animals', 'dinosaurs', 'architecture'].forEach(fid => {
  assert(families.some(f => f.id === fid), `Missing expected family: ${fid}`);
});

assert.strictEqual(products.length, 24, 'Catalog must contain 20 published + 4 draft keychain products');
products.forEach(p => {
  assert(!p.priceNote, `Product ${p.id} should not carry stale priceNote`);
  (p.variants || []).forEach(v => {
    assert(!/\(\s*\+?\s*₹\s*\d+\s*\)/.test(v.name), `Variant "${v.name}" on ${p.id} still has duplicate inline price`);
  });
});

['GRV-001', 'GRV-002', 'GRV-003', 'GRV-004', 'GRV-005'].forEach(id => {
  const prod = products.find(p => p.id === id);
  assert(prod && prod.assemblyConfig && prod.assemblyConfig.enabled === true, `${id} must have assemblyConfig.enabled = true`);
  assert(prod.familyId && prod.modelName, `${id} must have familyId and modelName`);
});
console.log('✔ [PASS] Test 1: V3 catalog schema, 4 families, clean variant labels, and DIY/Assembled models verified.');

// ---------------------------------------------------------------------------
// 2. Shared Configurator & Pricing Engine (js/configurator.js)
// ---------------------------------------------------------------------------
const configSandbox = { window: {} };
vm.runInNewContext(read('js/configurator.js'), configSandbox);
const Configurator = configSandbox.window.GravoraConfigurator;
assert(Configurator, 'GravoraConfigurator must attach to window');

assert.strictEqual(Configurator.cleanLabel('Walnut Stain Accent (+₹50)'), 'Walnut Stain Accent');

const roadster = products.find(p => p.id === 'GRV-001');
const diyPricing = Configurator.calculatePricing(roadster, {
  variant: roadster.variants[1] || roadster.variants[0],
  assembly: 'diy',
  options: {},
  quantity: 2
});
const asmPricing = Configurator.calculatePricing(roadster, {
  variant: roadster.variants[1] || roadster.variants[0],
  assembly: 'assembled',
  options: {},
  quantity: 2
});
assert(asmPricing.unitPrice > diyPricing.unitPrice, 'Assembled unitPrice must exceed DIY unitPrice when assemblyCharge > 0');
assert.strictEqual(diyPricing.totalPrice, diyPricing.unitPrice * 2, 'Total price must equal unitPrice * quantity');

// Independent pricing mode + dynamic option groups
const customProd = {
  id: 'TEST-1',
  name: 'Custom Model',
  price: 500,
  assemblyConfig: {
    enabled: true,
    pricingMode: 'independent',
    diyPrice: 450,
    assembledPrice: 800,
    extraPrepDays: 3
  },
  optionGroups: [
    {
      id: 'finish',
      name: 'Wood Finish',
      type: 'radio',
      required: true,
      choices: [
        { id: 'birch', label: 'Birch', priceOffset: 0 },
        { id: 'walnut', label: 'Walnut', priceOffset: 100 }
      ]
    },
    {
      id: 'addons',
      name: 'Extras',
      type: 'checkbox',
      required: false,
      choices: [
        { id: 'gift', label: 'Gift Box', priceOffset: 75 }
      ]
    }
  ]
};

assert.strictEqual(Configurator.getMinPrice(customProd), 450, 'getMinPrice must return lowest valid DIY price');
const indepPricing = Configurator.calculatePricing(customProd, {
  assembly: 'assembled',
  options: { finish: 'walnut', addons: ['gift'] },
  quantity: 1
});
assert.strictEqual(indepPricing.unitPrice, 975, 'Independent assembled (800) + walnut (100) + gift (75) = 975');
assert.strictEqual(indepPricing.extraPrepDays, 3, 'Extra prep days must propagate for assembled selection');

const invalidCheck = Configurator.validateState(customProd, { assembly: 'diy', options: {} });
assert.strictEqual(invalidCheck.valid, false, 'Missing required option group must fail validation');

const validCheck = Configurator.validateState(customProd, { assembly: 'diy', options: { finish: 'birch' } });
assert.strictEqual(validCheck.valid, true, 'Satisfied required option group must pass validation');

const sigDiy = Configurator.buildConfigSignature(roadster, { assembly: 'diy', variant: roadster.variants[0] });
const sigAsm = Configurator.buildConfigSignature(roadster, { assembly: 'assembled', variant: roadster.variants[0] });
assert.notStrictEqual(sigDiy, sigAsm, 'DIY and Assembled must generate distinct cart configuration signatures');
console.log('✔ [PASS] Test 2: GravoraConfigurator pricing modes, option groups, validation, and signatures verified.');

// ---------------------------------------------------------------------------
// 3. Cart Isolation, Never Auto-Open Drawer, Buy Now & Stale Price Detection
// ---------------------------------------------------------------------------
function makeStorage() {
  const store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
}
function makeEl() {
  return {
    innerHTML: '',
    textContent: '',
    style: {},
    dataset: {},
    classList: {
      set: new Set(),
      add(c) { this.set.add(c); },
      remove(c) { this.set.delete(c); },
      contains(c) { return this.set.has(c); }
    },
    querySelector: () => null,
    querySelectorAll: () => []
  };
}

const cartStorage = makeStorage();
const buyNowStorage = makeStorage();
const cartDrawerEl = makeEl();
const cartBackdropEl = makeEl();
const cartItemsEl = makeEl();
const cartCountEl = makeEl();
const cartSubtotalEl = makeEl();

const cartSandbox = {
  window: {
    GRAVORA_PRODUCTS: products,
    GRAVORA_BASE_PATH: '',
    GravoraConfigurator: Configurator,
    GravoraApp: { showToast: () => {}, openModal: () => {}, closeModal: () => {} },
    location: { href: '' }
  },
  document: {
    getElementById: (id) => ({
      cartDrawer: cartDrawerEl,
      cartBackdrop: cartBackdropEl,
      cartDrawerItems: cartItemsEl,
      cartCount: cartCountEl,
      cartDrawerSubtotal: cartSubtotalEl
    }[id] || null),
    querySelectorAll: () => [],
    addEventListener: () => {},
    body: { style: {} }
  },
  localStorage: cartStorage,
  sessionStorage: buyNowStorage,
  console
};
cartSandbox.window.localStorage = cartStorage;
vm.runInNewContext(read('js/cart.js'), cartSandbox);
const Cart = cartSandbox.window.GravoraCart;

Cart.addItem(roadster, roadster.variants[0], null, 1, 'diy', {});
Cart.addItem(roadster, roadster.variants[0], null, 1, 'assembled', {});
assert.strictEqual(Cart.getItems().length, 2, 'DIY and Assembled of same product must remain separate cart entries');
assert.strictEqual(cartDrawerEl.classList.contains('active'), false, 'addItem must NEVER auto-open the cart drawer');

Cart.renderDrawer();
assert(cartItemsEl.innerHTML.includes('Edit Options'), 'Cart drawer must render Edit Options action for configurable items');

// Simulate catalog price increase -> automatically synced without manual confirmation or NaN
const originalDiyUnit = Cart.getItems()[0].unitPrice;
roadster.assemblyConfig.diyPrice += 90;
Cart.renderDrawer();
assert(!cartItemsEl.innerHTML.includes('Confirm Updated Prices'), 'Cart drawer must NOT render price-update confirmation UI');
assert(!cartItemsEl.innerHTML.includes('NaN'), 'Cart drawer must NEVER contain NaN');
assert.strictEqual(Cart.getItems()[0].unitPrice, originalDiyUnit + 90, 'Cart must automatically sync to authoritative catalog price');
roadster.assemblyConfig.diyPrice -= 90; // restore
assert.strictEqual(Cart.getItems()[0].unitPrice, originalDiyUnit, 'Cart must automatically restore authoritative price');

// Reproduce observed multi-item cart configuration:
// - Motorcycle Fully Assembled: ₹620 × 1
// - Roadster DIY: ₹1,200 × 2
// - Roadster Fully Assembled: ₹1,450 × 1
// Subtotal must be exactly ₹4,470
Cart.clearCart();
const motorcycle = products.find(p => p.slug === '3d-wooden-motorcycle-kit');
assert(motorcycle, 'Motorcycle product must exist in catalog');
Cart.addItem(motorcycle, motorcycle.variants[0], null, 1, 'assembled', {});
Cart.addItem(roadster, roadster.variants[0], null, 2, 'diy', {});
Cart.addItem(roadster, roadster.variants[0], null, 1, 'assembled', {});
assert.strictEqual(Cart.getItems().length, 3, 'Cart must keep 3 distinct configurations separate');
assert.strictEqual(Cart.getSubtotal(), 4470, 'Observed cart configuration subtotal must equal exactly ₹4,470');

// Legacy cart migration: strip obsolete price-confirmation flags without losing items
const legacyItems = Cart.getItems().map(i => Object.assign({}, i, {
  priceChanged: true,
  authoritativeUnitPrice: 999,
  savedUnitPrice: 111
}));
cartStorage.setItem('gravora_cart_v1', JSON.stringify(legacyItems));
const migratedItems = Cart.getItems();
assert.strictEqual(migratedItems.length, 3, 'Migration must preserve all 3 cart items');
assert(!('priceChanged' in migratedItems[0]), 'Migration must remove obsolete priceChanged flag');
assert.strictEqual(Cart.getSubtotal(), 4470, 'Migrated cart subtotal must still equal exactly ₹4,470');

// Buy Now must not overwrite existing cart
Cart.startBuyNow(roadster, roadster.variants[0], null, 1, 'assembled', {});
assert.strictEqual(Cart.getItems().length, 3, 'startBuyNow must preserve existing cart items');
assert(buyNowStorage.getItem('gravora_buy_now_item'), 'startBuyNow must persist buy-now payload');
console.log('✔ [PASS] Test 3: Cart V3 line isolation, silent add, Edit Options, ₹4,470 subtotal, legacy migration, and Buy Now isolation verified.');

// ---------------------------------------------------------------------------
// 4. Checkout Page & WhatsApp Order Message Formatting
// ---------------------------------------------------------------------------
const checkoutHtml = read('checkout.html');
assert(checkoutHtml.includes('js/configurator.js'), 'checkout.html must include configurator.js');
assert(checkoutHtml.includes('js/delivery.js'), 'checkout.html must include delivery.js');
assert(checkoutHtml.includes('js/checkout.js'), 'checkout.html must include checkout.js');
assert(checkoutHtml.includes('Place Order on WhatsApp'), 'checkout.html must include Place Order on WhatsApp action');
assert(!checkoutHtml.includes('checkoutPriceNotice'), 'checkout.html must NOT contain checkoutPriceNotice');

const checkoutJs = read('js/checkout.js');
assert(checkoutJs.includes("checkoutMode === 'buynow'"), 'checkout.js must support buynow mode');
assert(checkoutJs.includes('extraPrepDays'), 'checkout.js must factor assembly extraPrepDays into delivery estimates');
assert(checkoutJs.includes("buildWhatsAppLink('message'") && checkoutJs.includes('917447444973'), 'checkout.js must target official WhatsApp order endpoint');
assert(!checkoutJs.includes('priceChangePendingConfirmation'), 'checkout.js must NOT block checkout with price confirmation');
console.log('✔ [PASS] Test 4: Dedicated checkout.html and js/checkout.js order & delivery logic verified.');

// ---------------------------------------------------------------------------
// 5. PDP 2-Column Sticky Layout, CSS & Generated Product Pages
// ---------------------------------------------------------------------------
const stylesCss = read('css/styles.css');
assert(stylesCss.includes('grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr)'), 'PDP grid must use balanced 2-column desktop layout');
assert(stylesCss.includes('top: 124px;'), 'PDP sticky gallery must clear navbar cleanly at top: 124px');
assert(stylesCss.includes('@media (max-width: 1023px)') && stylesCss.includes('position: static;'), 'PDP gallery must unstick at <=1023px');

const roadsterHtml = read('products/3d-wooden-vintage-roadster-kit/index.html');
[
  'pdp-gallery-col',
  'pdpFamilyModelsBlock',
  'pdpAssemblySection',
  'pdpOptionGroupsContainer',
  'pdpCreationSummary',
  'pdpHowItWorksBlock',
  'pdp-accordions',
  'Add to Cart',
  'Buy Now',
  'assembly-card-diy-placeholder',
  'cartProceedCheckoutBtn'
].forEach(token => {
  assert(roadsterHtml.includes(token), `Generated PDP missing V3 element: ${token}`);
});
assert(!roadsterHtml.includes('pdp-order-box'), 'Legacy 3-column pdp-order-box should be removed from PDP markup');
assert(!roadsterHtml.includes('cartDirectWaBtn'), 'Competing cartDirectWaBtn should be removed from cart drawer');
console.log('✔ [PASS] Test 5: PDP 2-column sticky layout, mobile unsticking CSS, and V3 configurator markup verified.');

// ---------------------------------------------------------------------------
// 6. Catalog Family Filter & Smart Card CTA
// ---------------------------------------------------------------------------
const catalogHtml = read('products/index.html');
assert(catalogHtml.includes('familyFilterBar'), 'Catalog page must include #familyFilterBar');
assert(catalogHtml.includes('selectCatalogFamily'), 'Catalog page must wire selectCatalogFamily');
assert(catalogHtml.includes('Choose Options'), 'Configurable product cards must display Choose Options');

const cartJs = read('js/cart.js');
assert(!cartJs.includes('getPriceAudit'), 'js/cart.js must NOT contain obsolete getPriceAudit()');
assert(!cartJs.includes('confirmUpdatedPrices'), 'js/cart.js must NOT contain obsolete confirmUpdatedPrices()');
console.log('✔ [PASS] Test 6: Catalog family filter bar, Choose Options CTAs, and clean cart/checkout flow verified.');

// ---------------------------------------------------------------------------
// 7. Admin Panel V3 Controls
// ---------------------------------------------------------------------------
const adminHtml = read('admin/index.html');
[
  '../js/configurator.js',
  'editProdFamilySelect',
  'editProdModelName',
  'editProdFeatured',
  'editAssemblyEnabled',
  'editingOptionGroupsContainer',
  'adminV3LivePreview'
].forEach(token => {
  assert(adminHtml.includes(token), `Admin index.html missing V3 control: ${token}`);
});

const adminJs = read('admin/admin-products.js');
['onFamilySelectChange', 'toggleAssemblyEditor', 'addOptionGroup', 'deleteOptionGroup'].forEach(fn => {
  assert(adminJs.includes(fn), `admin-products.js missing V3 handler: ${fn}`);
});
console.log('✔ [PASS] Test 7: Admin Panel V3 product family, assembly, and dynamic option group controls verified.');

console.log('\n=== ALL 7 GRAVORA V3 ARCHITECTURE TEST SUITES PASSED! ===');
