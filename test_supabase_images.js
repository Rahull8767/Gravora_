/**
 * GRAVORA — SUPABASE IMAGES & RESPONSIVE ASSET REGRESSION SUITE
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

console.log('=== STARTING SUPABASE IMAGES & RESPONSIVE ASSET SUITE ===\n');

// 1. GravoraImages helper tests (both relative paths & Supabase HTTPS URLs)
const imgSandbox = { window: {}, console };
imgSandbox.window = imgSandbox;
vm.runInNewContext(read('js/images.js'), imgSandbox);
const Images = imgSandbox.window.GravoraImages;

assert.strictEqual(Images.isAbsoluteUrl('https://ahwksfanhoobmhmxrvqq.supabase.co/storage/v1/object/public/catalog-images/catalog/test/a.webp'), true);
assert.strictEqual(Images.resolveUrl('https://ahwksfanhoobmhmxrvqq.supabase.co/storage/v1/object/public/catalog-images/catalog/test/a.webp', '../../'),
  'https://ahwksfanhoobmhmxrvqq.supabase.co/storage/v1/object/public/catalog-images/catalog/test/a.webp',
  'Absolute Supabase URLs must NEVER be prefixed with ../../');

const supaInfo = Images.srcset('https://ahwksfanhoobmhmxrvqq.supabase.co/storage/v1/object/public/catalog-images/catalog/vehicles/roadster/roadster.webp', '320px', '../../');
assert(supaInfo.srcset.includes('roadster-320w.webp 320w'), 'Supabase srcset must derive 320w');
assert(supaInfo.srcset.includes('roadster-480w.webp 480w'), 'Supabase srcset must derive 480w');
assert(supaInfo.srcset.includes('roadster-768w.webp 768w'), 'Supabase srcset must derive 768w');
assert(supaInfo.srcset.includes('roadster-1200w.webp 1200w'), 'Supabase srcset must derive 1200w');
assert(!supaInfo.srcset.includes('../../https://'), 'srcset must NEVER contain ../../https://');

const catInfo = Images.srcset('https://ahwksfanhoobmhmxrvqq.supabase.co/storage/v1/object/public/catalog-images/catalog/_categories/keychains-tags.webp', '400px', '');
assert(catInfo.srcset.includes('keychains-tags-320.webp 320w') && catInfo.srcset.includes('keychains-tags-640.webp 640w'), 'Category Supabase srcset must derive 320/480/640 widths');
console.log('✔ [PASS] 1. GravoraImages handles relative paths and Supabase URLs without ../../ prefixing.');

// 2. HTML checks: no ../../http, preconnect present, test upload files removed
const htmlFiles = [
  'index.html',
  'products/index.html',
  'products/3d-wooden-vintage-roadster-kit/index.html',
  'checkout.html'
];
htmlFiles.forEach(f => {
  const html = read(f);
  assert(!html.includes('../../http') && !html.includes('../http'), `Invalid relative prefix before http URL in ${f}`);
  assert(html.includes('rel="preconnect" href="https://ahwksfanhoobmhmxrvqq.supabase.co"'), `Missing Supabase preconnect in ${f}`);
  assert(html.includes('js/images.js'), `Missing js/images.js script in ${f}`);
});
assert(!fs.existsSync(path.join(ROOT, 'assets/uploads/security_test_photo.jpg')), 'security_test_photo.jpg must be deleted');
assert(!fs.existsSync(path.join(ROOT, 'assets/uploads/1796020709418_Rengoku.jpg')), 'anime test image must be deleted');
console.log('✔ [PASS] 2. Preconnect, js/images.js inclusion, clean URLs, and test upload removal verified.');

// 3. If data/image-map.json exists (post --apply), verify no product image points to assets/
const imageMapPath = path.join(ROOT, 'data/image-map.json');
if (fs.existsSync(imageMapPath)) {
  const pjson = JSON.parse(read('data/products.json'));
  pjson.products.forEach(p => {
    (p.images || []).forEach(img => {
      if (img.url) assert(!img.url.startsWith('assets/'), `Product ${p.id} image still points to assets/ after migration: ${img.url}`);
    });
  });
  console.log('✔ [PASS] 3. Post-migration products.json contains zero local assets/ product URLs.');
} else {
  console.log('ℹ [INFO] 3. data/image-map.json not yet generated (awaiting user --apply with SUPABASE_SERVICE_ROLE_KEY).');
}

// 4. Admin upload & storage migration checks
const adminJs = read('admin/admin-products.js');
assert(adminJs.includes('encodeProductWebpSet') && adminJs.includes('31536000') && adminJs.includes('upsert: false'), 'Admin uploads must generate multi-width WebPs with 31536000 cacheControl and upsert:false');
assert(adminJs.includes('deleteStorageImageIfUnused'), 'Admin photo removal must clean up unused storage files');
const migSql = read('supabase/migrations/20261207000001_catalog_images_folders.sql');
assert(migSql.includes("name LIKE 'catalog/%'") && migSql.includes('private.is_gravora_admin()'), 'Storage RLS migration must restrict catalog-images writes to admins under catalog/');
console.log('✔ [PASS] 4. Admin multi-width upload/cleanup and folder-scoped storage RLS verified.');

console.log('\n=== ALL SUPABASE IMAGES TESTS PASSED! ===');
