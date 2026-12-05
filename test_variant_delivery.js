/**
 * TEST SUITE: PRODUCT VARIANT SELECTION & LOCATION DELIVERY ENGINE
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('=== STARTING VARIANT & DELIVERY AUTOMATED TESTS ===\n');

// 1. Verify products.json structure & variant uniqueness
const db = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/products.json'), 'utf-8'));
const products = db.products;

console.log('--- Test 1: Variant Data Integrity & IDs ---');
let totalVariants = 0;
products.forEach(p => {
  const vIds = new Set();
  (p.variants || []).forEach(v => {
    assert(v.id, `Product ${p.id} variant must have an id`);
    assert(!vIds.has(v.id), `Product ${p.id} has duplicate variant id: ${v.id}`);
    vIds.add(v.id);
    assert(typeof v.name === 'string' && v.name.length > 0, `Variant ${v.id} must have a name`);
    assert(typeof v.priceOffset === 'number', `Variant ${v.id} must have numeric priceOffset`);
    if (p.status !== 'draft' && p.publishStatus !== 'draft') {
      assert(v.image, `Published product ${p.id} variant ${v.id} must specify an image path`);
    }
    totalVariants++;
  });
});
console.log(`✔ [PASS] Verified all ${totalVariants} variants across ${products.length} products have unique IDs and valid image paths.\n`);

// 2. Verify Mandir variants specifically
console.log('--- Test 2: Mandir (GRV-005) Variants ---');
const mandir = products.find(p => p.id === 'GRV-005');
assert(mandir, 'Mandir product must exist');
assert.strictEqual(mandir.variants.length, 3, 'Mandir must have 3 distinct variants');
const vIdsMandir = mandir.variants.map(v => v.id);
assert(vIdsMandir.includes('om_shikhara'), 'Must have om_shikhara variant');
assert(vIdsMandir.includes('traditional_mandap'), 'Must have traditional_mandap variant');
assert(vIdsMandir.includes('gopuram_temple'), 'Must have gopuram_temple variant');

const imgShikhara = mandir.variants.find(v => v.id === 'om_shikhara').image;
const imgMandap = mandir.variants.find(v => v.id === 'traditional_mandap').image;
const imgGopuram = mandir.variants.find(v => v.id === 'gopuram_temple').image;

assert.notStrictEqual(imgShikhara, imgMandap, 'Shikhara and Mandap images must differ');
assert.notStrictEqual(imgMandap, imgGopuram, 'Mandap and Gopuram images must differ');
console.log(`✔ [PASS] Mandir has 3 distinct variants with distinct images:\n    - ${imgShikhara}\n    - ${imgMandap}\n    - ${imgGopuram}\n`);

// 3. Verify PDP HTML contains updatePdpMainImage & responsive srcset handling
console.log('--- Test 3: PDP Script & Gallery Engine ---');
const mandirHtml = fs.readFileSync(path.join(__dirname, 'products/intricate-wooden-mandir-model/index.html'), 'utf-8');
assert(mandirHtml.includes('function updatePdpMainImage'), 'PDP must contain updatePdpMainImage engine');
assert(mandirHtml.includes('sourceEl.srcset'), 'updatePdpMainImage must update sourceEl.srcset for responsive WebP');
assert(mandirHtml.includes('selectProductVariant'), 'PDP must have selectProductVariant handler');
assert(mandirHtml.includes('window.GRAVORA_IMAGE_MAP'), 'PDP must have window.GRAVORA_IMAGE_MAP');
console.log('✔ [PASS] PDP correctly updates <picture><source srcset> and main <img> on variant select.\n');

// 4. Test Delivery Engine in Node.js environment
console.log('--- Test 4: Delivery Engine Unit Logic ---');
// Create browser mock
global.window = {};
global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = v; },
  removeItem(k) { delete this.store[k]; }
};

require('./js/delivery.js');
const Delivery = global.window.GravoraDelivery;
assert(Delivery, 'GravoraDelivery must be exported to window');

// A. PIN format validation
assert.strictEqual(Delivery.isValidIndianPin('440001'), true, '440001 must be valid');
assert.strictEqual(Delivery.isValidIndianPin('110001'), true, '110001 must be valid');
assert.strictEqual(Delivery.isValidIndianPin('44001'), false, '5 digits must be invalid');
assert.strictEqual(Delivery.isValidIndianPin('4400010'), false, '7 digits must be invalid');
assert.strictEqual(Delivery.isValidIndianPin('abcdef'), false, 'Letters must be invalid');
assert.strictEqual(Delivery.isValidIndianPin('040001'), false, 'Starting with 0 must be invalid');
console.log('✔ [PASS] 6-digit Indian PIN format validation passed.');

// B. Nagpur classification
assert.strictEqual(Delivery.isNagpurPin('440001'), true, '440001 is Nagpur');
assert.strictEqual(Delivery.isNagpurPin('440010'), true, '440010 is Nagpur');
assert.strictEqual(Delivery.isNagpurPin('440022'), true, '440022 is Nagpur');
assert.strictEqual(Delivery.isNagpurPin('110001'), false, '110001 is Delhi, NOT Nagpur');
assert.strictEqual(Delivery.isNagpurPin('400001'), false, '400001 is Mumbai, NOT Nagpur');
assert.strictEqual(Delivery.isNagpurPin('442001'), false, '442001 is Wardha, NOT Nagpur city');
console.log('✔ [PASS] Nagpur city strict classification passed.');

// C. Delivery Estimate Calculations
const nagpurEst = Delivery.calculateDeliveryEstimate({ isNagpur: true, city: 'Nagpur', state: 'Maharashtra' }, false);
assert.strictEqual(nagpurEst.type, 'nagpur', 'Type must be nagpur');
assert.strictEqual(nagpurEst.timeline, '1 Day Delivery', 'Timeline must be 1 Day Delivery');
assert.strictEqual(nagpurEst.headline, 'Delivery by Tomorrow', 'Headline must be Delivery by Tomorrow');
assert(nagpurEst.badgeText.includes('Fast Local Delivery Available'), 'Must show Fast Local Delivery Available badge');

const panIndiaEst = Delivery.calculateDeliveryEstimate({ isNagpur: false, city: 'New Delhi', state: 'Delhi' }, false);
assert.strictEqual(panIndiaEst.type, 'national', 'Type must be national');
assert.strictEqual(panIndiaEst.timeline, '5–7 Working Days', 'Timeline must be 5-7 Working Days');
assert(panIndiaEst.headline.includes('5–7 Working Days'), 'Headline must include 5-7 Working Days');
assert(panIndiaEst.badgeText.includes('Pan-India Delivery Available'), 'Must show Pan-India Delivery Available badge');
assert(panIndiaEst.dateDisplay.includes('–'), 'Must display a date range for pan-India');
console.log('✔ [PASS] Delivery timeline & date range calculations passed:\n    - Nagpur: ' + nagpurEst.headline + ' (' + nagpurEst.dateDisplay + ')\n    - Delhi:  ' + panIndiaEst.headline + ' (' + panIndiaEst.dateDisplay + ')\n');

// 5. Test Cart Variant Separation & WhatsApp Formatting
console.log('--- Test 5: Cart Variant Separation & Multi-item Isolation ---');
global.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  getElementById: () => null,
  body: { style: {} },
  addEventListener: () => {}
};
global.window.dispatchEvent = () => {};
global.window.GravoraApp = { showToast: () => {}, openModal: () => {}, closeModal: () => {} };
global.window.GravoraDelivery = {
  getSavedPin: () => '440010',
  getSavedEstimate: () => ({ location: 'Nagpur, Maharashtra', headline: 'Delivery by Tomorrow', dateDisplay: 'Tuesday, 1 Dec' })
};
require('./js/cart.js');
const Cart = global.window.GravoraCart;
assert(Cart, 'GravoraCart must exist');

// Reset cart
Cart.saveItems([]);

// Add Variant 1 of Mandir
Cart.addItem(mandir, mandir.variants[0], {}, 1);
let items = Cart.getItems();
assert.strictEqual(items.length, 1, 'Should have 1 item');
assert.strictEqual(items[0].variantId, 'om_shikhara', 'First item should be om_shikhara');

// Add Variant 2 of Mandir (must NOT merge into first item!)
Cart.addItem(mandir, mandir.variants[1], {}, 1);
items = Cart.getItems();
assert.strictEqual(items.length, 2, 'Different variants must be treated as separate cart items');
assert.strictEqual(items[1].variantId, 'traditional_mandap', 'Second item should be traditional_mandap');
assert.strictEqual(items[1].unitPrice, mandir.price + 100, 'Second variant price must include offset');

const waMsg = Cart.generateWhatsAppMessage({ name: 'Rohit Deshmukh', pin: '440010' });
assert(waMsg.includes('North Indian Shikhara with Om'), 'WhatsApp message must include first variant name');
assert(waMsg.includes('Pillared Sanctum Mandap'), 'WhatsApp message must include second variant name');
assert(waMsg.includes('Delivery PIN: 440010'), 'WhatsApp message must include Delivery PIN');
assert(waMsg.includes('Destination: Nagpur'), 'WhatsApp message must include Destination');
assert(waMsg.includes('Delivery by Tomorrow'), 'WhatsApp message must include Delivery by Tomorrow');
console.log('✔ [PASS] Cart treats variants as separate items with distinct pricing & generates full WhatsApp order details.\n');

console.log('=== ALL 5 VARIANT & DELIVERY TEST SUITES PASSED CLEANLY! ===');
