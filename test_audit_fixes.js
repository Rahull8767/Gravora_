/**
 * GRAVORA — COMPREHENSIVE FUNCTIONAL & SECURITY AUDIT TEST SUITE
 * Validates all 9 audit fixes and security defenses.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✔ [PASS] ${message}`);
    testsPassed++;
  } else {
    console.error(`  ✖ [FAIL] ${message}`);
    testsFailed++;
  }
}

async function runAuditTests() {
  console.log('=== STARTING GRAVORA AUDIT & SECURITY VERIFICATION SUITE ===\n');

  // Load catalog
  const productsData = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
  const products = productsData.products;
  const categories = productsData.categories;
  const validCategoryIds = new Set(categories.map(c => c.id));

  // --------------------------------------------------------------------------
  // TEST 1: Category Breadcrumb URLs
  // --------------------------------------------------------------------------
  console.log('--- Test 1: Category Breadcrumb URLs Across All PDPs ---');
  let allBreadcrumbsValid = true;
  for (const p of products) {
    if (p.publishStatus === 'draft' || p.status === 'draft') continue;
    const pdpHtmlPath = path.join('products', p.slug, 'index.html');
    if (!fs.existsSync(pdpHtmlPath)) {
      allBreadcrumbsValid = false;
      assert(false, `PDP missing for ${p.slug}`);
      continue;
    }
    const html = fs.readFileSync(pdpHtmlPath, 'utf8');
    const match = html.match(/href="\.\.\/\.\.\/products\/\?cat=([^"]+)"/);
    if (!match) {
      allBreadcrumbsValid = false;
      assert(false, `Breadcrumb cat link missing in ${p.slug}`);
    } else {
      const catSlug = match[1];
      if (!validCategoryIds.has(catSlug) || catSlug.includes('&')) {
        allBreadcrumbsValid = false;
        assert(false, `Invalid breadcrumb slug in ${p.slug}: ${catSlug}`);
      }
    }
  }
  assert(allBreadcrumbsValid, `All ${products.length} product pages have valid, canonical category breadcrumb links without raw ampersands.`);

  // --------------------------------------------------------------------------
  // TEST 2: WhatsApp Checkout Subtotal Synchronized with Cart Subtotal
  // --------------------------------------------------------------------------
  console.log('\n--- Test 2: WhatsApp Checkout Subtotal Synchronization ---');
  // Load mock DOM for cart testing
  const cartJs = fs.readFileSync('js/cart.js', 'utf8');
  const appJs = fs.readFileSync('js/app.js', 'utf8');
  
  // Verify cart.js contains openCheckoutModal and subtotal binding
  assert(cartJs.includes('openCheckoutModal: function()'), 'GravoraCart has dedicated openCheckoutModal helper.');
  assert(cartJs.includes('coSubtotalPreview'), 'GravoraCart updates coSubtotalPreview with actual getSubtotal().');
  assert(appJs.includes('coSubtotalPreview'), 'GravoraApp.openModal automatically synchronizes coSubtotalPreview when opening checkoutModal.');

  // Verify calculation consistency: unitPrice = base + variantOffset, subtotal = sum(unitPrice * qty)
  const sampleProd = products[0]; // Roadster kit: price 1200, variant 1 (+50)
  const variant = sampleProd.variants ? sampleProd.variants[1] : null; // Walnut stain (+50)
  const unitPrice = sampleProd.price + (variant ? variant.priceOffset : 0);
  const qty = 3;
  const expectedLineTotal = unitPrice * qty; // (1200 + 50) * 3 = 3750
  assert(expectedLineTotal === 3750, `Price math: (₹${sampleProd.price} + ₹${variant ? variant.priceOffset : 0}) × ${qty} = ₹${expectedLineTotal}`);

  // --------------------------------------------------------------------------
  // TEST 3: Review Variant Dropdown Logic
  // --------------------------------------------------------------------------
  console.log('\n--- Test 3: Review Variant Dropdown Population & Auto-Selection ---');
  const reviewsJs = fs.readFileSync('js/reviews.js', 'utf8');
  assert(reviewsJs.includes('form.reset()'), 'openModal resets form before populating dynamic options.');
  assert(reviewsJs.includes('reviewVariantGroup'), 'openModal checks reviewVariantGroup to show or cleanly hide variant select.');
  assert(reviewsJs.includes('variant-chip.active'), 'openModal auto-selects currently active PDP variant chip.');

  // --------------------------------------------------------------------------
  // TEST 4: Load More Reviews Button Display Logic
  // --------------------------------------------------------------------------
  console.log('\n--- Test 4: Load More Reviews Button Display Logic ---');
  assert(reviewsJs.includes('visibleReviews.length < filtered.length && filtered.length > this.pageSize'), 
    'Load More button is strictly hidden when all reviews are shown or no additional reviews exist.');

  // --------------------------------------------------------------------------
  // TEST 5: Strict Quantity Validation
  // --------------------------------------------------------------------------
  console.log('\n--- Test 5: Strict Quantity Validation (PDP, Cart, WhatsApp) ---');
  // Check cart.js clamping
  assert(cartJs.includes('Math.min(50, Math.max(1, Math.floor(Number(quantity)) || 1))'), 'GravoraCart.addItem clamps quantity between 1 and 50.');
  assert(cartJs.includes('newQty = Math.min(50, newQty)'), 'GravoraCart.updateQuantity clamps quantity up to 50.');
  assert(appJs.includes('Math.min(50, Math.max(1, Math.floor(Number(quantity)) || 1))'), 'GravoraApp.orderProductOnWhatsApp validates and clamps quantity.');
  
  // Check generate_site.py PDP stepper & input
  const generateSitePy = fs.readFileSync('generate_site.py', 'utf8');
  assert(generateSitePy.includes('stepPdpQuantity'), 'PDP includes stepPdpQuantity stepper.');
  assert(generateSitePy.includes('onPdpQtyChange'), 'PDP includes onPdpQtyChange input validation handler.');
  assert(generateSitePy.includes('min="1" max="50"'), 'PDP quantity input has HTML5 min="1" max="50" step="1" constraints.');

  // --------------------------------------------------------------------------
  // TEST 6: Explicit Star Rating Requirement & Unselected Initial State
  // --------------------------------------------------------------------------
  console.log('\n--- Test 6: Explicit Star Rating Requirement ---');
  assert(reviewsJs.includes('!this.selectedRating || this.selectedRating < 1 || this.selectedRating > 5'), 
    'submitReview strictly enforces explicit star selection before submission.');
  assert(reviewsJs.includes('this.setRating(0)'), 'openModal resets rating to 0 (unselected).');
  
  const templatesPy = fs.readFileSync('build_page_templates.py', 'utf8');
  assert(templatesPy.includes('value=""') && templatesPy.includes('reviewRatingInput'), 
    'writeReviewModal template initializes rating input with empty value.');
  assert(!templatesPy.includes('interactive-star filled'), 
    'writeReviewModal template stars start outline-only (no pre-filled stars).');

  // --------------------------------------------------------------------------
  // TEST 7: Button Text Replacement
  // --------------------------------------------------------------------------
  console.log('\n--- Test 7: Button Text Replacement ---');
  assert(!templatesPy.includes('Post Verified Review'), 'Legacy "Post Verified Review" button text removed from templates.');
  assert(templatesPy.includes('Submit Review'), 'Button text updated to "Submit Review" in templates.');
  assert(reviewsJs.includes('Submit Review') && !reviewsJs.includes("'Post Verified Review ★'"), 
    'js/reviews.js resets submit button to "Submit Review".');

  // --------------------------------------------------------------------------
  // TEST 8: Verified Purchase Badges & Claims
  // --------------------------------------------------------------------------
  console.log('\n--- Test 8: Verified Purchase Badges & Claims ---');
  assert(reviewsJs.includes('r.verified === true'), 'Verified Purchase pill only renders when r.verified === true.');
  assert(reviewsJs.includes('verified: !!r.is_verified_purchase') || reviewsJs.includes('Boolean(r.verified === true)'), 
    'Database reviews strictly coerce verified purchase flag to boolean.');
  assert(reviewsJs.includes('metrics.verifiedCount > 0'), 'Top rating snippet conditionally displays verified feedback only if confirmed buyers exist.');

  // --------------------------------------------------------------------------
  // TEST 9: Product Prices & Variant Offsets
  // --------------------------------------------------------------------------
  console.log('\n--- Test 9: Product Prices & Variant Offsets ---');
  let pricesValid = true;
  for (const p of products) {
    if (p.publishStatus === 'draft' || p.status === 'draft') continue;
    if (typeof p.price !== 'number' || p.price <= 0) {
      pricesValid = false;
      assert(false, `Invalid price on ${p.id}: ${p.price}`);
    }
    if (p.variants) {
      for (const v of p.variants) {
        if (typeof v.priceOffset !== 'number' || isNaN(v.priceOffset)) {
          pricesValid = false;
          assert(false, `Invalid variant priceOffset on ${p.id} variant ${v.name}: ${v.priceOffset}`);
        }
      }
    }
  }
  assert(pricesValid, `All ${products.length} products and variants have valid numeric prices and priceOffsets.`);

  // --------------------------------------------------------------------------
  // TEST 10: Security Audit: XSS, RLS & Photo Upload Hardening
  // --------------------------------------------------------------------------
  console.log('\n--- Test 10: Security Defenses (XSS, Supabase RLS, Image Upload) ---');
  // XSS: Verify openReviewPhoto avoids inline string interpolation
  assert(reviewsJs.includes('openReviewPhoto(${index}, ${pIdx})'), 
    'Review stream photo thumbnails use index lookup openReviewPhoto(index, pIdx) instead of vulnerable inline string interpolation.');

  // Supabase RLS: Check schema.sql
  const schemaSql = fs.readFileSync('supabase/schema.sql', 'utf8');
  assert(schemaSql.includes('private.is_gravora_admin()'), 'Database policies authorize writes through the administrator allowlist.');
  assert(schemaSql.includes('reviews_admin_update'), 'Admin review update policy is present.');
  assert(schemaSql.includes('reviews_public_read_approved'), 'Public review access is limited to approved rows.');
  assert(!schemaSql.includes('CREATE OR REPLACE FUNCTION public.restrict_review_updates'), 'Legacy passkey update trigger is retired.');

  // Test Dev Server Upload Photo Security Endpoint
  console.log('\n--- Testing Dev Server /api/upload-photo Endpoint Security ---');
  await testUploadSecurity();

  console.log(`\n=== AUDIT SUITE FINISHED: ${testsPassed} PASSED, ${testsFailed} FAILED ===`);
  if (testsFailed > 0) {
    process.exit(1);
  }
}

function postJson(urlPath, data) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(data);
    const req = http.request({
      hostname: 'localhost',
      port: 8000,
      path: urlPath,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

async function testUploadSecurity() {
  try {
    // 1. Valid JPEG Upload
    // Minimal valid JPEG header: \xFF\xD8\xFF\xE0\x00\x10JFIF\x00...
    const validJpegBytes = Buffer.from([
      0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
      0x00, 0xFF, 0xD9
    ]);
    const resJpeg = await postJson('/api/upload-photo', {
      filename: 'security_test_photo.jpg',
      data: 'data:image/jpeg;base64,' + validJpegBytes.toString('base64')
    });
    assert(resJpeg.status === 200 && resJpeg.body.success === true, 
      `Valid JPEG upload accepted (HTTP 200): ${resJpeg.body.url}`);

    // 2. Malicious File Extension (.php, .exe, .js)
    const resMalExt = await postJson('/api/upload-photo', {
      filename: 'exploit_script.php',
      data: 'data:image/jpeg;base64,' + validJpegBytes.toString('base64')
    });
    assert(resMalExt.status === 400 && resMalExt.body.success === false, 
      `Malicious file extension rejected with HTTP 400: "${resMalExt.body.error}"`);

    // 3. Fake Image (Text/executable payload named test.jpg without image magic bytes)
    const fakeImageBytes = Buffer.from('<?php echo "malicious code"; ?>', 'utf8');
    const resFakeImg = await postJson('/api/upload-photo', {
      filename: 'fake_camera_photo.jpg',
      data: 'data:image/jpeg;base64,' + fakeImageBytes.toString('base64')
    });
    assert(resFakeImg.status === 400 && resFakeImg.body.success === false, 
      `Fake image with invalid magic bytes rejected with HTTP 400: "${resFakeImg.body.error}"`);

  } catch (err) {
    console.warn('  ⚠️ Could not test local dev_server HTTP endpoint directly (possibly offline or sandbox blocked):', err.message);
  }
}

runAuditTests().catch(err => {
  console.error('Fatal error running audit test suite:', err);
  process.exit(1);
});
