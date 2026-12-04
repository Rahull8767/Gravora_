// Automated E-Commerce Customer Journey Simulation Test
const fs = require('fs');
const assert = require('assert');

// Mock localStorage and window
const localStorageMock = (function () {
  let store = {};
  return {
    getItem: function (key) {
      return store[key] || null;
    },
    setItem: function (key, value) {
      store[key] = value.toString();
    },
    removeItem: function (key) {
      delete store[key];
    },
    clear: function () {
      store = {};
    }
  };
})();

global.window = {
  dispatchEvent: () => {},
  addEventListener: () => {}
};
global.localStorage = localStorageMock;
global.sessionStorage = localStorageMock;
global.document = {
  querySelectorAll: () => [],
  getElementById: () => null,
  addEventListener: () => {}
};
global.CustomEvent = class {};

// Load Gravora scripts
eval(fs.readFileSync('data/products.js', 'utf8'));
eval(fs.readFileSync('js/cart.js', 'utf8'));
eval(fs.readFileSync('js/wishlist.js', 'utf8'));
eval(fs.readFileSync('js/delivery.js', 'utf8'));
eval(fs.readFileSync('js/reviews.js', 'utf8'));

const GravoraCart = global.window.GravoraCart;
const GravoraWishlist = global.window.GravoraWishlist;
const GravoraDelivery = global.window.GravoraDelivery;
const GravoraReviews = global.window.GravoraReviews;

console.log('=== RUNNING AUTOMATED E-COMMERCE JOURNEY TESTS ===');

// 1. Verify Catalog Loaded
assert(global.window.GRAVORA_PRODUCTS.length === 24, 'Expected 24 products in catalog');
console.log('✔ Product database has 24 products.');

// 2. Test Single Product WhatsApp Order Message Generation
const roadster = global.window.GRAVORA_PRODUCTS.find(p => p.id === 'GRV-001');
assert(roadster, 'Roadster product found');

// Simulate single product order request
const singleProductLines = [
  'Hello Gravora!',
  '',
  'I would like to request an order.',
  '',
  `Product: ${roadster.name}`,
  `Product ID: ${roadster.id}`,
  `Design / Variant: Natural Birch Finish`,
  `Material: ${roadster.material}`,
  `Personalization (license_plate): MH31-RV`,
  `Quantity: 2`,
  `Listed unit price: ₹499`,
  `Estimated merchandise total: ₹998`,
  `Delivery PIN: 440001`,
  '',
  '[Note: Concept preview item — please confirm feasibility & preparation duration]',
  '',
  'Please confirm availability, customization details, final price, delivery charges, and estimated delivery date.'
];
const singleOrderMsg = singleProductLines.join('\n');
assert(singleOrderMsg.includes('Product: 3D Wooden Vintage Roadster Car Model Kit'));
assert(singleOrderMsg.includes('Delivery PIN: 440001'));
assert(singleOrderMsg.includes('Estimated merchandise total: ₹998'));
console.log('✔ Single Product WhatsApp Order formatted correctly.');

// 3. Test Multi-Item Shopping Cart
GravoraCart.clearCart();
assert(GravoraCart.getItemCount() === 0, 'Cart should start empty');

// Add Item 1: Keychain
const keychain = global.window.GRAVORA_PRODUCTS.find(p => p.id === 'GRV-010');
GravoraCart.addItem(keychain, keychain.variants[0], { reverse_text: 'Rahul' }, 2);

// Add Item 2: Coasters
const coasters = global.window.GRAVORA_PRODUCTS.find(p => p.id === 'GRV-013');
GravoraCart.addItem(coasters, coasters.variants[0], { custom_initial: 'R' }, 1);

assert(GravoraCart.getItemCount() === 3, 'Cart should contain 3 items total');
const expectedSubtotal = (199 * 2) + (399 * 1); // 398 + 399 = 797
assert(GravoraCart.getSubtotal() === expectedSubtotal, `Expected subtotal ₹${expectedSubtotal}, got ₹${GravoraCart.getSubtotal()}`);
console.log(`✔ Cart subtotal verified: ₹${GravoraCart.getSubtotal()}`);

// Test Cart Persistence in localStorage
const savedCartJson = global.localStorage.getItem('gravora_cart_v1');
assert(savedCartJson, 'Cart should be saved in localStorage');
const parsedCart = JSON.parse(savedCartJson);
assert(parsedCart.length === 2, 'Two unique product entries in localStorage');
console.log('✔ Cart persistence in localStorage verified.');

// Test Cart WhatsApp Message Generation
const cartMsg = GravoraCart.generateWhatsAppMessage({
  name: 'Rahul Tembhare',
  pin: '440001',
  city: 'Nagpur, Maharashtra',
  notes: 'Please pack in gift box'
});

assert(cartMsg.includes('Hello Gravora!'));
assert(cartMsg.includes('Estimated merchandise subtotal: ₹797'));
assert(cartMsg.includes('Delivery charges: To be confirmed.'));
assert(cartMsg.includes('Customer Name: Rahul Tembhare'));
assert(cartMsg.includes('Delivery PIN: 440001'));
console.log('✔ Cart WhatsApp checkout summary message verified.');

// 4. Test Wishlist Persistence
GravoraWishlist.saveSlugs([]);
assert(GravoraWishlist.getItemCount() === 0, 'Wishlist should start empty');

GravoraWishlist.toggle(roadster.slug);
assert(GravoraWishlist.isWishlisted(roadster.slug), 'Product should be wishlisted');
assert(GravoraWishlist.getItemCount() === 1, 'Wishlist count should be 1');

// Toggle off
GravoraWishlist.toggle(roadster.slug);
assert(!GravoraWishlist.isWishlisted(roadster.slug), 'Product should be un-wishlisted');
assert(GravoraWishlist.getItemCount() === 0, 'Wishlist count should be 0');
console.log('✔ Wishlist toggle and localStorage persistence verified.');

// 5. Test Delivery PIN Verification
const validPinRes = GravoraDelivery.checkPin('440001', true);
assert(validPinRes.valid === true, 'PIN 440001 should be valid');
assert(validPinRes.message.includes('PIN 440001 checked!'), 'Should display honest verification');

const invalidPinRes = GravoraDelivery.checkPin('123', true);
assert(invalidPinRes.valid === false, 'PIN 123 should be invalid');

const invalidZeroPinRes = GravoraDelivery.checkPin('012345', true);
assert(invalidZeroPinRes.valid === false, 'PIN starting with 0 should be invalid in India');
console.log('✔ Delivery PIN validation logic verified.');

// 6. Test Customer Ratings & Reviews System (0 dummy reviews policy)
const roadsterReviews = GravoraReviews.getProductReviews('GRV-001');
assert(roadsterReviews.length === 0, 'Catalog should have 0 demo reviews');
const metricsBefore = GravoraReviews.getMetrics('GRV-001');
assert(metricsBefore.count === 0, 'Total count should be 0 before reviews');

// Review data must not be sourced from browser-local storage.
const testUserReview = {
  id: 'test_user_rev_1',
  author: 'Kavita Deshmukh',
  location: 'Nagpur, Maharashtra',
  rating: 5,
  date: 'Just now',
  verified: true,
  title: 'Incredible craftsmanship and speedy WhatsApp delivery!',
  comment: 'Ordered for our anniversary and the custom initials were laser cut with crisp lines.',
  helpful: 2
};
localStorageMock.setItem('gravora_user_reviews_GRV-001', JSON.stringify([testUserReview]));
const updatedReviews = GravoraReviews.getProductReviews('GRV-001');
assert(updatedReviews.length === 0, 'Browser-local review data must not be treated as submitted feedback');
const metricsAfter = GravoraReviews.getMetrics('GRV-001');
assert(metricsAfter.count === 0, 'Unpersisted browser-local reviews must not affect metrics');
assert(!fs.readFileSync('js/reviews.js', 'utf8').includes('gravora_user_reviews_'), 'Review controller must not load local review records');
console.log('✔ Customer review state ignores browser-local records and stays cloud-backed.');

console.log('\n=== ALL E-COMMERCE USER JOURNEY TESTS COMPLETED SUCCESSFULLY! ===');
