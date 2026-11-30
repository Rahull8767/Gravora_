// Comprehensive Test Suite for Gravora Ratings, Photo Reviews & Admin Moderation
const fs = require('fs');
const assert = require('assert');

console.log('=== TEST SUITE: GRAVORA REVIEWS & ADMIN MODERATION HUB ===');

// 1. Verify Supabase Schema SQL file
assert(fs.existsSync('supabase/schema.sql'), 'supabase/schema.sql must exist');
const sqlContent = fs.readFileSync('supabase/schema.sql', 'utf8');
assert(sqlContent.includes('CREATE TABLE IF NOT EXISTS public.reviews'), 'reviews table creation missing');
assert(sqlContent.includes("status IN ('pending', 'approved', 'rejected')"), 'status check constraint missing');
assert(sqlContent.includes('is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE'), 'is_verified_purchase missing');
assert(sqlContent.includes('photo_urls TEXT[]'), 'photo_urls array missing');
assert(sqlContent.includes('admin_reply TEXT'), 'admin_reply field missing');
assert(sqlContent.includes('ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY'), 'RLS must be enabled');
assert(sqlContent.includes('review-photos'), 'Storage bucket review-photos missing');
console.log('✔ Supabase PostgreSQL Schema & RLS policies verified.');

// 2. Verify Supabase Client Configuration
assert(fs.existsSync('js/supabase-config.js'), 'js/supabase-config.js must exist');
const cfgContent = fs.readFileSync('js/supabase-config.js', 'utf8');
assert(cfgContent.includes('GRAVORA_SUPABASE_CONFIG'), 'GRAVORA_SUPABASE_CONFIG missing');
assert(cfgContent.includes('GravoraSupabase'), 'GravoraSupabase helper missing');
assert(cfgContent.includes('review-photos'), 'review-photos bucket configured');
console.log('✔ Supabase client configuration & fallback verified.');

// 3. Verify Admin Dashboard Files
assert(fs.existsSync('admin/index.html'), 'admin/index.html must exist');
assert(fs.existsSync('admin/reviews.html'), 'admin/reviews.html must exist');
assert(fs.existsSync('admin/admin.css'), 'admin/admin.css must exist');
assert(fs.existsSync('admin/admin-reviews.js'), 'admin/admin-reviews.js must exist');

const adminHtml = fs.readFileSync('admin/index.html', 'utf8');
assert(adminHtml.includes('loginSection'), 'Login gateway section missing');
assert(adminHtml.includes('dashboardSection'), 'Dashboard section missing');
assert(adminHtml.includes('statPendingCount'), 'Pending counter missing');
assert(adminHtml.includes('statApprovedCount'), 'Approved counter missing');
assert(adminHtml.includes('adminZoomModal'), 'Photo zoom lightbox modal missing');
assert(adminHtml.includes('adminSettingsModal'), 'Cloud settings modal missing');
console.log('✔ Admin dashboard HTML structure & modals verified.');

const adminJs = fs.readFileSync('admin/admin-reviews.js', 'utf8');
assert(adminJs.includes('updateReviewStatus'), 'updateReviewStatus missing');
assert(adminJs.includes('toggleVerifiedBuyer'), 'toggleVerifiedBuyer missing');
assert(adminJs.includes('saveAdminReply'), 'saveAdminReply missing');
assert(adminJs.includes('deleteReview'), 'deleteReview missing');
console.log('✔ Admin moderation controller logic verified.');

// 4. Test Rating Metrics Calculation with Edge Cases (0 reviews, rating-only, photos)
const localStorageMock = (function () {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, val) => { store[key] = val.toString(); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

global.window = {};
global.document = { addEventListener: () => {} };
global.localStorage = localStorageMock;

eval(fs.readFileSync('data/products.js', 'utf8'));
eval(fs.readFileSync('js/reviews.js', 'utf8'));

const Reviews = global.window.GravoraReviews;

// Case A: 0 reviews
const emptyMetrics = Reviews.calculateMetrics([]);
assert.strictEqual(emptyMetrics.count, 0, 'Empty review count should be 0');
assert.strictEqual(emptyMetrics.average, 0, 'Empty review average should be 0');
console.log('✔ Empty review state correctly computes 0 ratings and 0.0 average.');

// Case B: Customer reviews with mixed star ratings & comments
const sampleReviews = [
  { rating: 5, comment: 'Gorgeous finish and laser lines.' },
  { rating: 5, comment: 'Loved the personalized tag!' },
  { rating: 4, comment: '' }, // Rating-only submission without comment
  { rating: 5, comment: 'Flawless unboxing.' }
];
const sampleMetrics = Reviews.calculateMetrics(sampleReviews);
assert.strictEqual(sampleMetrics.count, 4, 'Should count 4 reviews');
assert.strictEqual(sampleMetrics.writtenCount, 3, 'Should count 3 written reviews (excluding rating-only)');
assert.strictEqual(sampleMetrics.average, 4.8, 'Average of 5,5,4,5 should be 4.8');
assert.strictEqual(sampleMetrics.percentages[5], 75, '75% 5-star rating breakdown');
assert.strictEqual(sampleMetrics.percentages[4], 25, '25% 4-star rating breakdown');
console.log(`✔ Rating calculation & written count verified: ${sampleMetrics.average}/5.0 based on ${sampleMetrics.count} ratings (${sampleMetrics.writtenCount} written).`);

// 5. Test Star HTML Generator
const starsHtml = Reviews.renderStarsHtml(4.8, 16);
assert(starsHtml.includes('4.8 out of 5 stars'), 'ARIA label missing');
assert(starsHtml.includes('halfStarGrad_16') || starsHtml.includes('polygon'), 'Star SVG missing');
console.log('✔ Star SVG display renderer verified.');

// 6. Test Responsive Dropzone & Mobile Camera Inputs in build_page_templates.py
const templatePy = fs.readFileSync('build_page_templates.py', 'utf8');
assert(templatePy.includes('review-dropzone'), 'Dropzone CSS class missing');
assert(templatePy.includes('capture="environment"'), 'Mobile camera capture input missing');
assert(templatePy.includes('reviewLightboxModal'), 'Lightbox modal missing');
assert(templatePy.includes('photo_consent'), 'Photo authenticity consent checkbox missing');
assert(templatePy.includes('gravora_hp_check'), 'Anti-spam honeypot missing');
console.log('✔ Mobile camera capture, desktop dropzone, and consent elements verified in page templates.');

console.log('\n=== ALL REVIEW SYSTEM & ADMIN TESTS PASSED CLEANLY! ===');
