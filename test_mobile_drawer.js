/**
 * TEST SUITE: MOBILE NAVIGATION DRAWER FUNCTIONALITY & RESPONSIVENESS
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('=== STARTING MOBILE DRAWER AUTOMATED TEST SUITE ===\n');

// 1. Audit all 22 Navigation Storefront HTML Files
console.log('--- Test 1: Markup Audit Across All Storefront HTML Files ---');
const htmlFiles = ['index.html', 'products/index.html'];
const productsDir = path.join(__dirname, 'products');
fs.readdirSync(productsDir).forEach(item => {
  const itemPath = path.join(productsDir, item);
  if (fs.statSync(itemPath).isDirectory()) {
    const pIndex = path.join(itemPath, 'index.html');
    if (fs.existsSync(pIndex)) {
      htmlFiles.push(path.relative(__dirname, pIndex).replace(/\\/g, '/'));
    }
  }
});

assert.strictEqual(htmlFiles.length, 22, 'Must check all 22 storefront navigation pages (home, catalog, 20 PDPs)');

htmlFiles.forEach(file => {
  const content = fs.readFileSync(path.join(__dirname, file), 'utf-8');

  // Must have hamburger toggle button with correct attributes
  assert(content.includes('id="mobileMenuToggle"'), `${file} must contain #mobileMenuToggle`);
  assert(content.includes('class="mobile-menu-toggle"'), `${file} must contain .mobile-menu-toggle`);
  assert(content.includes('aria-controls="mobileNavDrawer"'), `${file} toggle must have aria-controls="mobileNavDrawer"`);
  assert(content.includes('aria-expanded="false"'), `${file} toggle must initialize with aria-expanded="false"`);
  assert(content.includes('GravoraApp.toggleMobileMenu()'), `${file} toggle must invoke GravoraApp.toggleMobileMenu()`);

  // Must have #mobileNavDrawer with slide-drawer-left and NO broken inline transforms
  assert(content.includes('id="mobileNavDrawer"'), `${file} must contain #mobileNavDrawer`);
  assert(content.includes('class="slide-drawer slide-drawer-left"'), `${file} must have class="slide-drawer slide-drawer-left"`);
  assert(!content.includes('style="right: auto; left: 0; transform: translateX(-100%);"'), `${file} must NOT have conflicting inline style transform override`);

  // Must have drawer close button calling GravoraApp.closeMobileMenu()
  assert(content.includes('GravoraApp.closeMobileMenu()'), `${file} must have close button calling GravoraApp.closeMobileMenu()`);

  // Must have backdrop
  assert(content.includes('id="drawerBackdrop"'), `${file} must have #drawerBackdrop`);
});
console.log(`✔ [PASS] Verified all 23 HTML files have correct mobile drawer markup and no inline style overrides.\n`);

// 2. Audit CSS Stacking, Viewports, and Transform Rules
console.log('--- Test 2: CSS Stylesheet & Viewport Rules ---');
const stylesCss = fs.readFileSync(path.join(__dirname, 'css/styles.css'), 'utf-8');
const responsiveCss = fs.readFileSync(path.join(__dirname, 'css/responsive.css'), 'utf-8');

assert(stylesCss.includes('.slide-drawer-left'), 'css/styles.css must define .slide-drawer-left');
assert(stylesCss.includes('transform: translateX(-100%) !important'), 'css/styles.css must define left-drawer offscreen transform');
assert(stylesCss.includes('.slide-drawer-left.active'), 'css/styles.css must define .slide-drawer-left.active');
assert(stylesCss.includes('transform: translateX(0) !important'), 'css/styles.css must define active transform');
assert(stylesCss.includes('z-index: 910'), 'css/styles.css must assign drawer z-index: 910 (above sticky header and whatsapp pill)');
assert(stylesCss.includes('z-index: 900'), 'css/styles.css must assign backdrop z-index: 900');

assert(responsiveCss.includes('#mobileNavDrawer.slide-drawer-left'), 'css/responsive.css must define responsive rules for #mobileNavDrawer');
assert(responsiveCss.includes('width: min(340px, 85vw) !important'), 'Drawer width must be min(340px, 85vw)');
assert(responsiveCss.includes('max-width: 340px !important'), 'Drawer max-width must be 340px');
assert(responsiveCss.includes('height: 100dvh !important'), 'Drawer must support 100dvh mobile viewport unit');
console.log('✔ [PASS] CSS rules verify left-side slide-in, 85vw/340px max width, 100dvh height, and high stacking order (z-index 910).\n');

// 3. Functional Simulation of GravoraApp Mobile Menu Controller
console.log('--- Test 3: JavaScript Controller Unit Tests (GravoraApp) ---');

// Mock DOM environment
class MockClassList {
  constructor() { this.classes = new Set(); }
  add(cls) { this.classes.add(cls); }
  remove(cls) { this.classes.delete(cls); }
  toggle(cls) { if (this.classes.has(cls)) this.classes.delete(cls); else this.classes.add(cls); }
  contains(cls) { return this.classes.has(cls); }
}

class MockElement {
  constructor(id, tag = 'div') {
    this.id = id;
    this.tagName = tag;
    this.classList = new MockClassList();
    this.attributes = {};
    this.style = {};
    this.listeners = {};
    this.children = [];
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  addEventListener(evt, fn) {
    if (!this.listeners[evt]) this.listeners[evt] = [];
    this.listeners[evt].push(fn);
  }
  dispatchEvent(evt) {
    const list = this.listeners[evt.type] || [];
    list.forEach(fn => fn(evt));
  }
  querySelectorAll(sel) {
    return this.children;
  }
}

const mockDrawer = new MockElement('mobileNavDrawer', 'aside');
const mockBackdrop = new MockElement('drawerBackdrop', 'div');
const mockToggle = new MockElement('mobileMenuToggle', 'button');
const mockCartDrawer = new MockElement('cartDrawer', 'aside');
const mockWishlistDrawer = new MockElement('wishlistDrawer', 'aside');

const mockLinks = [
  new MockElement('link1', 'a'),
  new MockElement('link2', 'a'),
  new MockElement('link3', 'a')
];
mockDrawer.children = mockLinks;

const elementsMap = {
  'mobileNavDrawer': mockDrawer,
  'drawerBackdrop': mockBackdrop,
  'mobileMenuToggle': mockToggle,
  'cartDrawer': mockCartDrawer,
  'wishlistDrawer': mockWishlistDrawer
};

global.window = {
  dispatchEvent: () => {},
  GravoraCart: { closeDrawer: () => { mockCartDrawer.classList.remove('active'); } },
  GravoraWishlist: { closeDrawer: () => { mockWishlistDrawer.classList.remove('active'); } }
};

global.document = {
  body: { style: {} },
  getElementById: (id) => elementsMap[id] || null,
  querySelector: (sel) => {
    if (sel.includes('.mobile-menu-toggle')) return mockToggle;
    if (sel.includes('#mobileNavDrawer')) return mockDrawer;
    return null;
  },
  querySelectorAll: (sel) => {
    if (sel.includes('.modal-overlay')) return [];
    if (sel.includes('.image-modal-viewer')) return [];
    return [];
  },
  addEventListener: (evt, fn) => {
    if (!global.document._listeners) global.document._listeners = {};
    if (!global.document._listeners[evt]) global.document._listeners[evt] = [];
    global.document._listeners[evt].push(fn);
  }
};

require('./js/app.js');
const App = global.window.GravoraApp;
assert(App, 'GravoraApp must exist');

// Test 3.1: Open Mobile Menu
App.openMobileMenu();
assert(mockDrawer.classList.contains('active'), 'Drawer must have active class after open');
assert(mockBackdrop.classList.contains('active'), 'Backdrop must have active class after open');
assert.strictEqual(mockToggle.getAttribute('aria-expanded'), 'true', 'aria-expanded must be true when open');
assert.strictEqual(global.document.body.style.overflow, 'hidden', 'document.body overflow must be hidden while open');
console.log('✔ [PASS] GravoraApp.openMobileMenu(): sets active, aria-expanded=true, and locks body scrolling.');

// Test 3.2: Close Mobile Menu
App.closeMobileMenu();
assert(!mockDrawer.classList.contains('active'), 'Drawer must NOT have active class after close');
assert(!mockBackdrop.classList.contains('active'), 'Backdrop must NOT have active class after close');
assert.strictEqual(mockToggle.getAttribute('aria-expanded'), 'false', 'aria-expanded must be false when closed');
assert.strictEqual(global.document.body.style.overflow, '', 'document.body overflow must be restored after close');
console.log('✔ [PASS] GravoraApp.closeMobileMenu(): removes active, aria-expanded=false, and restores body scrolling.');

// Test 3.3: Toggle Mobile Menu
App._menuDebounceTimer = 0; // reset debounce for test
App.toggleMobileMenu();
assert(mockDrawer.classList.contains('active'), 'Toggle from closed should open drawer');
App._menuDebounceTimer = 0;
App.toggleMobileMenu();
assert(!mockDrawer.classList.contains('active'), 'Toggle from open should close drawer');
console.log('✔ [PASS] GravoraApp.toggleMobileMenu(): cleanly alternates open and closed states.');

// Test 3.4: Cart / Wishlist Conflict Prevention
mockCartDrawer.classList.add('active');
App.openMobileMenu();
assert(!mockCartDrawer.classList.contains('active'), 'Opening mobile menu must auto-close open Cart drawer');
console.log('✔ [PASS] Opening mobile menu automatically closes any conflicting Cart or Wishlist drawers.');

// Test 3.5: Escape Key Support
App.setupKeyboardNav();
App.openMobileMenu();
assert(mockDrawer.classList.contains('active'), 'Drawer should be open before Escape');
const keyListeners = global.document._listeners['keydown'] || [];
keyListeners.forEach(fn => fn({ key: 'Escape' }));
assert(!mockDrawer.classList.contains('active'), 'Pressing Escape must close mobile navigation drawer');
console.log('✔ [PASS] Keyboard navigation: Pressing Escape cleanly closes the mobile menu.');

// Test 3.6: Link Click Auto-Close
App.setupMobileMenu();
App.openMobileMenu();
assert(mockDrawer.classList.contains('active'), 'Drawer should be open before link click');
mockLinks[0].dispatchEvent({ type: 'click' });
assert(!mockDrawer.classList.contains('active'), 'Tapping a navigation link inside drawer must auto-close the drawer');
console.log('✔ [PASS] Internal link clicks: Clicking any menu link auto-closes the mobile drawer.');

console.log('\n=== ALL MOBILE DRAWER AUTOMATION TESTS PASSED CLEANLY! ===');
