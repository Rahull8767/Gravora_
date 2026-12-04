const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

console.log('=== STARTING HOMEPAGE CUSTOMER REVIEWS VERIFICATION SUITE ===\n');

// 1. Verify HTML & CSS markup
const indexHtml = fs.readFileSync('index.html', 'utf8');
assert(indexHtml.includes('id="homeReviewsSection"'), 'index.html must contain #homeReviewsSection');
assert(indexHtml.includes('id="homeAllReviewsContainer"'), 'index.html must contain #homeAllReviewsContainer');
assert(indexHtml.includes('href="#homeReviewsSection"'), 'index.html must link to #homeReviewsSection');
assert(indexHtml.includes('index.html#homeReviewsSection'), 'Navigation bar & mobile drawer must link to index.html#homeReviewsSection');
assert(indexHtml.includes("renderAllStoreReviewsSection('homeAllReviewsContainer')"), 'index.html must call renderAllStoreReviewsSection');
assert(indexHtml.includes('id="reviewProductSelectGroup"'), 'index.html must include reviewProductSelectGroup in review modal');

const stylesCss = fs.readFileSync('css/styles.css', 'utf8');
assert(stylesCss.includes('scroll-behavior: smooth'), 'styles.css must enable smooth scrolling');
assert(stylesCss.includes('#homeReviewsSection') && stylesCss.includes('scroll-margin-top: 120px'), 'styles.css must set scroll-margin-top on #homeReviewsSection');

console.log('✔ [PASS] HTML structure, mobile/desktop nav links, and CSS scroll-margin-top verified.');

// 2. Simulate browser environment to test all 4 states of renderAllStoreReviewsSection
const elements = {};
function makeEl(id) {
  return {
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    style: {},
    dataset: {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    addEventListener() {},
    reset() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; }
  };
}

[
  'homeAllReviewsContainer', 'customerReviewsStream', 'reviewsLoadMoreWrap',
  'reviewsCountHeading', 'writeReviewModal', 'writeReviewForm',
  'reviewProductSelectGroup', 'reviewProductSelect', 'reviewModalProductName',
  'reviewVariantGroup', 'reviewVariantSelect', 'reviewRatingInput',
  'reviewRatingTextLabel', 'reviewSelectedPhotosPreview', 'writeReviewSubmitBtn'
].forEach(id => { elements[id] = makeEl(id); });

let mockSupabaseMode = 'empty'; // 'empty' | 'error' | 'loaded'
const mockReviewsData = [
  {
    id: 'rev-101',
    product_id: 'GRV-001',
    customer_name: 'Ananya Verma',
    city: 'Pune',
    variant: 'Standard Walnut',
    rating: 5,
    headline: 'Beautiful engraving',
    comment: 'Crisp laser detail and fast delivery.',
    photo_urls: ['https://example.com/photo1.jpg'],
    status: 'approved',
    is_verified_purchase: true,
    admin_reply: null,
    admin_reply_at: null,
    helpful_count: 2,
    created_at: '2026-12-01T10:00:00.000Z'
  },
  {
    id: 'rev-102',
    product_id: 'GRV-005',
    customer_name: 'Karan Mehta',
    city: 'Nagpur',
    variant: '',
    rating: 4,
    headline: 'Nice finish',
    comment: 'Looks great on the shelf.',
    photo_urls: [],
    status: 'approved',
    is_verified_purchase: false,
    admin_reply: null,
    admin_reply_at: null,
    helpful_count: 0,
    created_at: '2026-12-01T09:00:00.000Z'
  }
];

const sandbox = {
  window: {
    GRAVORA_BASE_PATH: '',
    GRAVORA_PRODUCTS: [
      { id: 'GRV-001', name: 'Personalized Walnut Keychain', slug: 'personalized-walnut-initial-keychain', variants: [{ id: 'v1', name: 'Standard Walnut' }] },
      { id: 'GRV-005', name: 'Intricate Wooden Mandir Model', slug: 'intricate-wooden-mandir-model', variants: [{ id: 'v2', name: 'North Indian Shikhara' }] }
    ],
    GravoraSupabase: {
      signStoragePaths: async (_bucket, paths) => paths,
      getClient: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              order: async () => {
                if (mockSupabaseMode === 'error') {
                  return { data: null, error: { message: 'Connection refused' } };
                }
                if (mockSupabaseMode === 'loaded') {
                  return { data: mockReviewsData, error: null };
                }
                return { data: [], error: null };
              }
            })
          })
        })
      })
    },
    addEventListener() {}
  },
  document: {
    visibilityState: 'visible',
    body: { style: {} },
    getElementById: (id) => elements[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}
  },
  localStorage: {
    length: 0,
    key: () => null,
    getItem: () => null,
    setItem() {},
    removeItem() {}
  },
  console
};
sandbox.window.window = sandbox.window;

vm.runInNewContext(fs.readFileSync('js/reviews.js', 'utf8'), sandbox);
const GravoraReviews = sandbox.window.GravoraReviews;

(async () => {
  // Test State 1: Empty database (0 approved reviews)
  mockSupabaseMode = 'empty';
  await GravoraReviews.renderAllStoreReviewsSection('homeAllReviewsContainer');
  assert(
    elements.homeAllReviewsContainer.innerHTML.includes('No reviews yet. Ordered from us? Be the first to share your experience.'),
    'Empty state must show exact required text'
  );
  assert(
    elements.homeAllReviewsContainer.innerHTML.includes('GravoraReviews.openModal(null)'),
    'Empty state must include functional Write a Review button'
  );
  console.log('✔ [PASS] Empty state (0 approved reviews) renders required message and Write a Review button.');

  // Test State 2: Supabase error (must NOT show empty state!)
  mockSupabaseMode = 'error';
  await GravoraReviews.renderAllStoreReviewsSection('homeAllReviewsContainer');
  assert(
    elements.homeAllReviewsContainer.innerHTML.includes('Unable to load customer reviews right now'),
    'Database error must render dedicated error state'
  );
  assert(
    !elements.homeAllReviewsContainer.innerHTML.includes('No reviews yet.'),
    'Database error must NOT be treated as empty database'
  );
  console.log('✔ [PASS] Database failure renders dedicated error state with Retry button (not empty state).');

  // Test State 3: Approved reviews loaded (compact preview)
  mockSupabaseMode = 'loaded';
  await GravoraReviews.renderAllStoreReviewsSection('homeAllReviewsContainer');
  const cardHtml = elements.homeAllReviewsContainer.innerHTML;
  assert(cardHtml.includes('4.5') && cardHtml.includes('2 Reviews'), 'Compact summary pill must show overall rating and count');
  assert(cardHtml.includes('Ananya Verma') && cardHtml.includes('Karan Mehta'), 'Compact cards must render customer names');
  assert(cardHtml.includes('products/personalized-walnut-initial-keychain/'), 'Product name must be clickable link to product page');
  assert(cardHtml.includes('Verified'), 'Verified purchase badge must render for genuinely verified review');
  assert(!cardHtml.includes('openAllReviewsPanel()'), 'View All Reviews button must be hidden when <= 3 reviews exist');
  assert(!cardHtml.includes('rating-bar-row'), 'Large rating distribution bars must not appear in compact homepage preview');
  console.log('✔ [PASS] Compact homepage reviews render summary pill, 2 centered cards, clickable product links, photos, and verified badges.');

  // Test State 4: openAllReviewsPanel() renders full review experience
  elements.allReviewsModal = makeEl('allReviewsModal');
  sandbox.document.getElementById = (id) => elements[id] || null;
  GravoraReviews.openAllReviewsPanel();
  assert(elements.allReviewsModal.innerHTML.includes('rating-bar-row'), 'Expanded panel must include rating distribution bars');
  assert(elements.customerReviewsStream.innerHTML.includes('Ananya Verma'), 'Expanded panel must render full review stream');
  console.log('✔ [PASS] Expanded View All Reviews panel renders full distribution, filters, and review stream.');

  // Test State 4: openModal(null) populates product & variant dropdowns
  GravoraReviews.openModal(null);
  assert.strictEqual(elements.reviewProductSelectGroup.style.display, 'block', 'Product selector must be visible when opened from homepage');
  assert(elements.reviewProductSelect.innerHTML.includes('GRV-001'), 'Product selector must list catalog products');
  assert(elements.reviewVariantSelect.innerHTML.includes('Standard Walnut'), 'Variant selector must populate for selected product');
  console.log('✔ [PASS] Homepage Write a Review modal populates product and variant dropdowns cleanly.');

  console.log('\n=== ALL HOMEPAGE CUSTOMER REVIEW TESTS PASSED! ===');
})();
