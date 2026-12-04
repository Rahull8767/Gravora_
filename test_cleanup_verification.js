const fs = require('fs');
const assert = require('assert');

console.log('=== VERIFYING GRAVORA CLEANUP REQUIREMENTS ===');

// 1. Catalog 0 dummy reviews and Available to Order
const productsData = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
assert.strictEqual(productsData.products.length, 24, 'Should have 24 products (20 published + 4 draft)');

let dummyReviewsFound = 0;
let conceptBadgesFound = 0;
for (const p of productsData.products) {
  if (p.reviews && p.reviews.length > 0) dummyReviewsFound++;
  if (p.rating !== undefined) dummyReviewsFound++;
  if (p.reviewCount !== undefined) dummyReviewsFound++;
  if (p.publishStatus !== 'draft' && p.status !== 'draft' && p.status !== 'Available to Order') conceptBadgesFound++;
  if (p.isConcept !== false) conceptBadgesFound++;
}
assert.strictEqual(dummyReviewsFound, 0, 'No product should have dummy reviews/ratings');
assert.strictEqual(conceptBadgesFound, 0, 'All 20 products must have Available to Order and isConcept: false');
console.log('✔ Catalog verified: 0 dummy reviews, all 20 products Available to Order.');

// 2. No fake marketing statistics in HTML files
const htmlFiles = ['index.html', 'products/index.html'];
const forbiddenStats = [
  '180+ Happy Gifting',
  '4.9 / 5.0 Average Customer Rating',
  '100% Genuine Handcrafted Orders',
  'community-reviews-section'
];
for (const f of htmlFiles) {
  const content = fs.readFileSync(f, 'utf8');
  for (const phrase of forbiddenStats) {
    assert(!content.includes(phrase), `File ${f} must not contain forbidden phrase "${phrase}"`);
  }
}
console.log('✔ Storefront verified: All fake marketing statistics and placeholder testimonials removed.');

// 3. reviews.js empty state
const reviewsJs = fs.readFileSync('js/reviews.js', 'utf8');
assert(reviewsJs.includes('No reviews yet. Be the first to review this product.'), 'Must contain required empty review text');
assert(!reviewsJs.includes('baseReviews = prod.reviews'), 'Must not restore dummy reviews from prod.reviews');
console.log('✔ reviews.js verified: Proper empty state text present, fallback dummy logic removed.');

// 4. Cart & Wishlist image resolution & drawer headers
const cartJs = fs.readFileSync('js/cart.js', 'utf8');
assert(cartJs.includes('resolveImage: function'), 'GravoraCart must have resolveImage');
assert(cartJs.includes('getBasePath: function'), 'GravoraCart must have getBasePath');
assert(cartJs.includes('GravoraCart.renderDrawer()'), 'GravoraCart must render drawer on DOMContentLoaded');

const wishlistJs = fs.readFileSync('js/wishlist.js', 'utf8');
assert(wishlistJs.includes('resolveImage: function'), 'GravoraWishlist must have resolveImage');
assert(wishlistJs.includes('getBasePath: function'), 'GravoraWishlist must have getBasePath');
assert(wishlistJs.includes('GravoraWishlist.renderDrawer()'), 'GravoraWishlist must render drawer on DOMContentLoaded');

console.log('✔ Cart & Wishlist drawer verified: Image resolution, base path handling, and DOM init synchronized.');

// 5. Check no empty img src in HTML
const glob = require('fs').readdirSync;
const pdpFiles = fs.readdirSync('products').filter(f => fs.statSync('products/' + f).isDirectory());
for (const dir of pdpFiles) {
  const pPath = `products/${dir}/index.html`;
  if (fs.existsSync(pPath)) {
    const html = fs.readFileSync(pPath, 'utf8');
    assert(!html.includes('src=""') && !html.includes("src=''"), `Empty image src found in ${pPath}`);
  }
}
console.log('✔ No empty image sources (src="") exist across product pages.');

console.log('=== ALL CLEANUP REQUIREMENTS VERIFIED SUCCESSFULLY! ===');
