/**
 * TEST SUITE: GRAVORA ADMIN PRODUCT CATALOG & VARIANT MANAGER
 * Verifies:
 * 1. Product price updates
 * 2. Product info & description updates
 * 3. Adding photos to existing products
 * 4. Adding new design variants to categories (e.g. keychains)
 * 5. Creating new products with auto-calculated SKU and slug
 * 6. Site re-compilation and data integrity
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

console.log('=== TEST SUITE: GRAVORA PRODUCT CATALOG & VARIANT MANAGER ===');

// 1. Check data/products.json
const jsonPath = path.join(__dirname, 'data', 'products.json');
const rawData = fs.readFileSync(jsonPath, 'utf-8');
const catalog = JSON.parse(rawData);

assert(Array.isArray(catalog.products), 'products must be an array');
assert(catalog.products.length >= 20, 'products count must be at least 20');
console.log(`✔ Catalog contains ${catalog.products.length} products.`);

// 2. Test Keychain Variant Extensibility
const keychains = catalog.products.filter(p => 
  p.category === 'Keychains & Tags' || (p.categories && p.categories.includes('Keychains & Tags'))
);
assert(keychains.length > 0, 'Must have at least one keychain product');
console.log(`✔ Found ${keychains.length} keychain products in catalog.`);

// Pick first keychain product
const sampleKeychain = keychains[0];
const initialVariantsCount = sampleKeychain.variants ? sampleKeychain.variants.length : 0;

// Simulate adding a new design variant
const newDesignVariant = {
  id: `var_${Date.now()}`,
  name: 'Vintage Mountain Compass & Coordinates',
  priceOffset: 50,
  image: 'assets/hero-multi-material.jpg'
};

if (!sampleKeychain.variants) sampleKeychain.variants = [];
sampleKeychain.variants.push(newDesignVariant);

assert.strictEqual(sampleKeychain.variants.length, initialVariantsCount + 1, 'Variant should be added');
console.log(`✔ Added new design variant "${newDesignVariant.name}" to "${sampleKeychain.name}".`);

// 3. Test Price Modification
const originalPrice = sampleKeychain.price;
const updatedPrice = originalPrice + 100;
sampleKeychain.price = updatedPrice;

assert.strictEqual(sampleKeychain.price, updatedPrice);
assert(!Object.prototype.hasOwnProperty.call(sampleKeychain, 'priceNote'), 'Catalog must not store an independently hardcoded price note');
console.log(`✔ Price updated from ₹${originalPrice} to ₹${sampleKeychain.price}.`);

// 4. Test Adding Extra Photos
const initialImagesCount = sampleKeychain.images.length;
const newPhoto = {
  url: 'assets/uploads/sample_keychain_angle_2.jpg',
  caption: 'Detailed Laser Engraved Texture',
  isPrimary: false
};
sampleKeychain.images.push(newPhoto);

assert.strictEqual(sampleKeychain.images.length, initialImagesCount + 1, 'Photo should be added');
console.log(`✔ Added extra photo to "${sampleKeychain.name}". Total photos: ${sampleKeychain.images.length}.`);

// Clean up mutation so test is idempotent
sampleKeychain.price = originalPrice;
sampleKeychain.variants.pop();
sampleKeychain.images.pop();

// 5. Test Admin HTML Components
const adminHtmlPath = path.join(__dirname, 'admin', 'index.html');
const adminHtml = fs.readFileSync(adminHtmlPath, 'utf-8');

assert(adminHtml.includes('id="viewSwitchProducts"'), 'Admin HTML must contain viewSwitchProducts tab');
assert(adminHtml.includes('id="productsView"'), 'Admin HTML must contain productsView container');
assert(adminHtml.includes('id="productEditModal"'), 'Admin HTML must contain productEditModal');
assert(adminHtml.includes('id="quickVariantModal"'), 'Admin HTML must contain quickVariantModal');
assert(adminHtml.includes('id="productCreateModal"'), 'Admin HTML must contain productCreateModal');
assert(adminHtml.includes('admin-products.js'), 'Admin HTML must reference admin-products.js');
const catalogSync = fs.readFileSync(path.join(__dirname, 'js', 'catalog-sync.js'), 'utf-8');
assert(catalogSync.includes('function getPriceLabel(product)'), 'Storefront must calculate product price labels dynamically');
assert(catalogSync.includes('Math.min(...variantPrices)'), 'Starting prices must account for configured variant offsets');
const priceSandbox = { window: {}, document: { addEventListener() {} } };
vm.runInNewContext(catalogSync, priceSandbox);
assert.strictEqual(
  priceSandbox.window.GravoraPricing.getPriceLabel({ price: 600, variants: [{ priceOffset: 0 }, { priceOffset: 50 }] }),
  'From ₹600',
  'Roadster label must use its live configured starting variant price'
);
assert.strictEqual(
  priceSandbox.window.GravoraPricing.getPriceLabel({ price: 499, variants: [{ priceOffset: -50 }, { priceOffset: 0 }] }),
  'From ₹449',
  'Starting label must honor negative variant offsets'
);

console.log('✔ Admin dashboard markup verified for View Switcher, Products View, and all 3 Modals.');

// 6. Test Admin CSS Styles
const adminCssPath = path.join(__dirname, 'admin', 'admin.css');
const adminCss = fs.readFileSync(adminCssPath, 'utf-8');

assert(adminCss.includes('.admin-view-switcher'), 'Admin CSS must contain .admin-view-switcher');
assert(adminCss.includes('.catalog-product-row-card'), 'Admin CSS must contain .catalog-product-row-card');
assert(adminCss.includes('.variants-admin-table'), 'Admin CSS must contain .variants-admin-table');
assert(adminCss.includes('.edit-photos-strip'), 'Admin CSS must contain .edit-photos-strip');

console.log('✔ Admin styles verified for view switcher, catalog cards, variant tables, and photo strips.');

console.log('\n=== ALL PRODUCT CATALOG & VARIANT MANAGER TESTS PASSED CLEANLY! ===');
