import json
import os

with open('data/products.json', 'r', encoding='utf-8') as f:
    db = json.load(f)

products = db['products']
categories = db['categories']
materials = db['materials']

HEADER_CATEGORIES_HTML = """
  <div class="category-nav-bar">
    <div class="category-nav-list">
      <div class="category-nav-item"><a href="{base_path}products/">All Products</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=personalized-gifts">Personalized Gifts</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=keychains-tags">Keychains & Tags</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=photo-frames">Photo Frames</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=little-worlds-3d-art">Little Worlds — 3D Art</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=3d-models-diy-kits">3D Models & DIY Kits</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=home-decor">Home Decor</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=desk-essentials">Desk Essentials</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=coasters">Coasters</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=leather-accessories">Leather Accessories</a></div>
      <div class="category-nav-item"><a href="{base_path}products/?cat=business-corporate-gifts">Corporate Gifting</a></div>
      <div class="category-nav-item"><a href="{base_path}index.html#homeReviewsSection">Customer Reviews</a></div>
    </div>
  </div>
"""

def get_shared_header(base_path=''):
    return f"""
    <!-- Announcement Bar -->
    <div class="announcement-bar">
      <div class="bar-left">
        <span>✦ PERSONALISED GIFTS</span>
        <span>◇ MULTI-MATERIAL LASER CRAFTS</span>
        <span>PAN-INDIA WHATSAPP ORDER REQUESTS</span>
      </div>
      <div class="bar-right">
        <a href="#" onclick="GravoraApp.openGeneralEnquiry(); return false;">
          <span>Need Custom Gifting? Chat on WhatsApp ↗</span>
        </a>
      </div>
    </div>

    <!-- Main Sticky Navigation -->
    <header class="main-header">
      <div class="nav-container">
        <button class="mobile-menu-toggle" id="mobileMenuToggle" aria-label="Open mobile navigation menu" aria-expanded="false" aria-controls="mobileNavDrawer" onclick="GravoraApp.toggleMobileMenu(); return false;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>

        <a class="brand-logo" href="{base_path}index.html" aria-label="Gravora Home">
          <img src="{base_path}assets/gravora-logo.png" alt="GRAVORA — Crafted to Leave a Mark">
        </a>

        <!-- Live Header Search -->
        <div class="header-search">
          <form class="search-form" action="{base_path}products/" method="get">
            <input class="search-input" type="search" name="q" placeholder="Search handcrafted gifts, keychains, 3D models..." autocomplete="off">
            <button class="search-btn" type="submit" aria-label="Search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </form>
          <div class="search-results-dropdown"></div>
        </div>

        <!-- Header Actions: Wishlist, Cart & WhatsApp -->
        <div class="header-actions">
          <button class="action-btn" onclick="GravoraWishlist.openDrawer()" aria-label="Wishlist">
            <div class="action-icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              <span class="badge-count wishlist-count-badge" style="display: none;">0</span>
            </div>
            <span>Wishlist</span>
          </button>

          <button class="action-btn" onclick="GravoraCart.openDrawer()" aria-label="Shopping Cart">
            <div class="action-icon-wrap">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
              <span class="badge-count cart-count-badge" style="display: none;">0</span>
            </div>
            <span>Cart</span>
          </button>

          <a class="header-wa-btn" href="#" onclick="GravoraApp.openGeneralEnquiry(); return false;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.101-.476-.15-.677.15-.2.3-.778.978-.954 1.179-.176.2-.351.226-.652.075-1.579-.787-2.616-1.404-3.66-3.197-.277-.476.277-.442.793-1.474.088-.176.044-.326-.022-.476-.067-.15-.678-1.631-.93-2.235-.244-.588-.493-.508-.677-.518-.175-.008-.376-.01-.577-.01-.2 0-.527.075-.803.376-.276.301-1.054 1.03-1.054 2.511s1.079 2.912 1.229 3.113c.151.2 2.124 3.243 5.146 4.549.718.311 1.279.497 1.716.636.722.23 1.379.197 1.9.12.58-.088 1.78-.727 2.031-1.43.25-.702.25-1.304.175-1.43-.075-.126-.276-.201-.577-.351z"/>
            </svg>
            <span>WhatsApp Enquiry</span>
          </a>
        </div>
      </div>
    </header>

    <!-- Mobile Search Bar -->
    <div class="mobile-search-bar" style="display: none;">
      <form class="search-form" action="{base_path}products/" method="get">
        <input class="search-input" type="search" name="q" placeholder="Search gifts, keychains, decor..." autocomplete="off">
        <button class="search-btn" type="submit" aria-label="Search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>
      </form>
    </div>

    {HEADER_CATEGORIES_HTML.format(base_path=base_path)}
    """

def get_shared_drawers_and_modals(base_path=''):
    return f"""
    <!-- Global Drawer Backdrop -->
    <div class="drawer-backdrop" id="drawerBackdrop"></div>

    <!-- Slide-over Shopping Cart Drawer -->
    <aside class="slide-drawer" id="cartDrawer" aria-label="Shopping Cart">
      <div class="drawer-header">
        <h3 class="drawer-title">Shopping Cart <span class="drawer-count-pill" id="cartDrawerCount">0 items</span></h3>
        <button class="drawer-close" onclick="GravoraCart.closeDrawer()" aria-label="Close cart">✕</button>
      </div>
      <div class="drawer-body" id="cartDrawerItems">
        <!-- Cart items rendered by js/cart.js -->
      </div>
      <div class="drawer-footer" id="cartDrawerFooter" style="display: none;">
        <div class="drawer-subtotal-row">
          <span>Estimated Subtotal:</span>
          <strong id="cartDrawerSubtotal">₹0</strong>
        </div>
        <div class="drawer-delivery-note">
          ℹ️ Delivery charges and final payable amount are confirmed by Gravora after checking your delivery PIN on WhatsApp. No payment is collected on this website.
        </div>
        <button class="btn btn-whatsapp btn-block" onclick="GravoraCart.openCheckoutModal()">
          Send Order Request on WhatsApp ↗
        </button>
        <button class="btn btn-ghost btn-block btn-sm" onclick="GravoraCart.closeDrawer()">
          Continue Browsing
        </button>
      </div>
    </aside>

    <!-- Slide-over Wishlist Drawer -->
    <aside class="slide-drawer" id="wishlistDrawer" aria-label="Wishlist">
      <div class="drawer-header">
        <h3 class="drawer-title">Saved Items <span class="drawer-count-pill" id="wishlistDrawerCount">0 items</span></h3>
        <button class="drawer-close" onclick="GravoraWishlist.closeDrawer()" aria-label="Close wishlist">✕</button>
      </div>
      <div class="drawer-body" id="wishlistDrawerItems">
        <!-- Wishlist items rendered by js/wishlist.js -->
      </div>
    </aside>

    <!-- Mobile Navigation Drawer -->
    <aside class="slide-drawer slide-drawer-left" id="mobileNavDrawer" aria-label="Mobile Navigation">
      <div class="drawer-header">
        <a href="{base_path}index.html" aria-label="Gravora Home" style="display: flex; align-items: center;">
          <img src="{base_path}assets/gravora-logo.png" alt="GRAVORA" style="height: 38px;">
        </a>
        <button class="drawer-close" onclick="GravoraApp.closeMobileMenu()" aria-label="Close mobile navigation menu">✕</button>
      </div>
      <div class="drawer-body">
        <h4 style="font-size: 0.8125rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--bronze-gold); margin-bottom: 12px;">Shop Categories</h4>
        <ul style="display: flex; flex-direction: column; gap: 12px; font-weight: 600;">
          <li><a href="{base_path}index.html">Home</a></li>
          <li><a href="{base_path}products/">All Products</a></li>
          <li><a href="{base_path}products/?cat=personalized-gifts">Personalized Gifts</a></li>
          <li><a href="{base_path}products/?cat=keychains-tags">Keychains & Tags</a></li>
          <li><a href="{base_path}products/?cat=photo-frames">Photo Frames</a></li>
          <li><a href="{base_path}products/?cat=little-worlds-3d-art">Little Worlds — 3D Art</a></li>
          <li><a href="{base_path}products/?cat=3d-models-diy-kits">3D Models & DIY Kits</a></li>
          <li><a href="{base_path}products/?cat=home-decor">Home Decor</a></li>
          <li><a href="{base_path}products/?cat=desk-essentials">Desk Essentials</a></li>
          <li><a href="{base_path}products/?cat=coasters">Coasters</a></li>
          <li><a href="{base_path}products/?cat=leather-accessories">Leather Accessories</a></li>
          <li><a href="{base_path}products/?cat=business-corporate-gifts">Corporate Gifting</a></li>
          <li><a href="{base_path}index.html#homeReviewsSection" onclick="GravoraApp.closeMobileMenu()">Customer Reviews</a></li>
        </ul>
        <hr style="border: 0; border-top: 1px solid var(--sand-soft); margin: 20px 0;">
        <h4 style="font-size: 0.8125rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--bronze-gold); margin-bottom: 12px;">Customer Care</h4>
        <ul style="display: flex; flex-direction: column; gap: 10px; font-size: 0.875rem; color: var(--gray-brown-muted);">
          <li><a href="#" onclick="GravoraApp.closeMobileMenu(); GravoraApp.openModal('policyModal'); return false;">Shipping & Delivery Policy</a></li>
          <li><a href="#" onclick="GravoraApp.closeMobileMenu(); GravoraApp.openModal('policyModal'); return false;">Returns & Replacements</a></li>
          <li><a href="#" onclick="GravoraApp.closeMobileMenu(); GravoraApp.openModal('policyModal'); return false;">Custom Order Guidelines</a></li>
          <li><a href="#" onclick="GravoraApp.closeMobileMenu(); GravoraApp.openGeneralEnquiry(); return false;">WhatsApp Support: +91 74474 44973</a></li>
        </ul>
      </div>
    </aside>

    <!-- Checkout Modal (Prepares WhatsApp message with customer details) -->
    <div class="modal-overlay" id="checkoutModal">
      <div class="modal-box">
        <div class="modal-head">
          <h3 class="modal-title">Complete WhatsApp Order</h3>
          <button class="modal-close-btn" onclick="GravoraApp.closeModal('checkoutModal')">✕</button>
        </div>
        <p class="modal-intro">
          No online payment is collected on this website. Provide your name and delivery PIN below. WhatsApp will open with your complete order breakdown so our team can confirm stock, delivery charges, and final pricing.
        </p>
        <form id="checkoutDetailsForm" onsubmit="
          event.preventDefault();
          const fd = new FormData(this);
          GravoraCart.openWhatsAppCheckout({{
            name: fd.get('name'),
            pin: fd.get('pin'),
            city: fd.get('city'),
            notes: fd.get('notes')
          }});
        ">
          <div class="checkout-form-grid">
            <div class="checkout-field full-col">
              <label for="co_name">Your Name *</label>
              <input id="co_name" name="name" type="text" placeholder="e.g. Rahul Sharma" required>
            </div>
            <div class="checkout-field">
              <label for="co_pin">Delivery PIN Code *</label>
              <input id="co_pin" name="pin" type="text" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" title="Please enter a valid 6-digit Indian PIN code" placeholder="e.g. 440001" required>
            </div>
            <div class="checkout-field">
              <label for="co_city">City / State *</label>
              <input id="co_city" name="city" type="text" placeholder="e.g. Nagpur, Maharashtra" required>
            </div>
            <div class="checkout-field full-col">
              <label for="co_notes">Special Instructions or Customization Notes</label>
              <textarea id="co_notes" name="notes" rows="3" placeholder="Add custom names, dates, or specific finish requirements..."></textarea>
            </div>
          </div>
          <div class="order-summary-box">
            <div style="display: flex; justify-content: space-between; font-weight: 700; margin-bottom: 4px;">
              <span>Estimated Merchandise Subtotal:</span>
              <span id="coSubtotalPreview">₹0</span>
            </div>
            <div style="font-size: 0.75rem; color: var(--gray-brown-muted);">
              Shipping charges & final payable amount will be quoted directly in WhatsApp chat based on your PIN code.
            </div>
          </div>
          <button class="btn btn-whatsapp btn-block btn-lg" type="submit" style="margin-top: 18px;">
            Continue to WhatsApp ↗
          </button>
        </form>
      </div>
    </div>

    <!-- Policies & Terms Modal -->
    <div class="modal-overlay" id="policyModal">
      <div class="modal-box" style="max-width: 680px;">
        <div class="modal-head">
          <h3 class="modal-title">Gravora Store Policies & Guidelines</h3>
          <button class="modal-close-btn" onclick="GravoraApp.closeModal('policyModal')">✕</button>
        </div>
        <div style="font-size: 0.875rem; color: var(--charcoal-ink); line-height: 1.65; max-height: 60vh; overflow-y: auto; padding-right: 8px;">
          <h4 style="font-size: 1rem; color: var(--walnut-deep); margin: 16px 0 6px;">1. Ordering & Payment Policy</h4>
          <p>Gravora does not process online credit card, debit card, or payment gateway transactions through this website. All orders are submitted as structured enquiries via WhatsApp (+91 74474 44973). Final pricing, material feasibility, delivery fees, and order confirmation are finalized directly with our team.</p>
          
          <h4 style="font-size: 1rem; color: var(--walnut-deep); margin: 16px 0 6px;">2. Handcrafted Manufacturing & Production Timelines</h4>
          <p>Our creations are precision laser-cut and engraved using a Creality Falcon A1C (10W blue diode laser) with a working envelope of approximately 150 × 150 mm. Ready-to-order stock items dispatch in 1–2 working days. Made-to-order personalized pieces typically take 2–4 working days for layout, laser cutting, hand sanding, and finish curing.</p>

          <h4 style="font-size: 1rem; color: var(--walnut-deep); margin: 16px 0 6px;">3. Pan-India Shipping & Delivery Charges</h4>
          <p>We ship pan-India through reliable domestic couriers. Standard delivery charges vary by package weight, dimensions, and destination PIN code. Exact shipping costs and tracking links are shared upon order confirmation on WhatsApp.</p>

          <h4 style="font-size: 1rem; color: var(--walnut-deep); margin: 16px 0 6px;">4. Returns & Replacement Policy</h4>
          <p>Due to the bespoke nature of personalized and made-to-order items, custom-engraved products cannot be returned unless received damaged or with a manufacturing error. In the rare event of transit damage, please provide an unboxing video/photograph within 24 hours of delivery for a prompt replacement.</p>

          <h4 style="font-size: 1rem; color: var(--walnut-deep); margin: 16px 0 6px;">5. Photo Uploads for Custom Engravings</h4>
          <p>For photo-engraved portraits and plaques, high-contrast, well-lit digital photos should be sent directly in our WhatsApp chat after requesting the order. We preview photo suitability before starting production.</p>
        </div>
        <div style="margin-top: 20px; text-align: right;">
          <button class="btn btn-primary btn-sm" onclick="GravoraApp.closeModal('policyModal')">Understood</button>
        </div>
      </div>
    </div>

    <!-- Write a Customer Review Modal -->
    <div class="modal-overlay" id="writeReviewModal">
      <div class="modal-box" style="max-width: 620px; max-height: 90vh; overflow-y: auto;">
        <div class="modal-head">
          <div>
            <h3 class="modal-title">Write a Customer Review</h3>
            <div id="reviewModalProductName" style="font-size: 0.8125rem; color: var(--bronze-gold); font-weight: 600; margin-top: 2px;"></div>
          </div>
          <button class="modal-close-btn" onclick="GravoraReviews.closeModal()">✕</button>
        </div>

        <form id="writeReviewForm" onsubmit="GravoraReviews.submitReview(event)">
          <!-- Anti-spam Honeypot & Timestamp -->
          <input type="text" name="gravora_hp_check" style="display:none !important; position:absolute; left:-9999px;" tabindex="-1" autocomplete="off">

          <!-- Interactive Star Selector -->
          <div style="margin-bottom: 20px; text-align: center; background: var(--cream-clean); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-light);" id="reviewStarSelectorWrap">
            <div style="font-size: 0.8125rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--gray-brown-muted); margin-bottom: 8px;">Overall Rating *</div>
            <div class="interactive-stars-row" id="reviewInteractiveStars">
              <svg class="interactive-star" data-star="1" onclick="GravoraReviews.setRating(1)" width="32" height="32" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              <svg class="interactive-star" data-star="2" onclick="GravoraReviews.setRating(2)" width="32" height="32" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              <svg class="interactive-star" data-star="3" onclick="GravoraReviews.setRating(3)" width="32" height="32" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              <svg class="interactive-star" data-star="4" onclick="GravoraReviews.setRating(4)" width="32" height="32" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              <svg class="interactive-star" data-star="5" onclick="GravoraReviews.setRating(5)" width="32" height="32" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
            </div>
            <div id="reviewRatingTextLabel" style="font-size: 0.8125rem; font-weight: 600; color: var(--walnut-deep); margin-top: 6px;">Tap a star to rate (1 to 5 stars) *</div>
            <input type="hidden" id="reviewRatingInput" name="rating" value="">
          </div>

          <div class="checkout-form-grid" style="margin-bottom: 16px;">
            <div class="checkout-field">
              <label for="rev_author">Your Name *</label>
              <input id="rev_author" name="author" type="text" placeholder="e.g. Pooja Sharma" required>
            </div>
            <div class="checkout-field">
              <label for="rev_city">City / State (Optional)</label>
              <input id="rev_city" name="city" type="text" placeholder="e.g. Pune, Maharashtra">
            </div>
            <div class="checkout-field full-col" id="reviewProductSelectGroup" style="display: none;">
              <label for="reviewProductSelect">Select Handcrafted Product *</label>
              <select id="reviewProductSelect" onchange="GravoraReviews.onModalProductChange(this.value)" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-light); border-radius: var(--radius-sm); font-size: 0.875rem; background: #fff;"></select>
            </div>
            <div class="checkout-field full-col" id="reviewVariantGroup">
              <label for="reviewVariantSelect">Purchased Product Variant (Optional)</label>
              <select id="reviewVariantSelect" name="variant" style="width: 100%; padding: 10px 12px; border: 1px solid var(--border-light); border-radius: var(--radius-sm); font-size: 0.875rem; background: #fff;"></select>
            </div>
            <div class="checkout-field full-col">
              <label for="rev_title">Review Headline (Optional)</label>
              <input id="rev_title" name="title" type="text" placeholder="e.g. The laser engraving detail and wood finish exceeded expectations!">
            </div>
            <div class="checkout-field full-col">
              <label for="rev_comment">Your Detailed Experience &amp; Feedback (Optional)</label>
              <textarea id="rev_comment" name="comment" rows="3" placeholder="How was the handcrafted finish, packaging, and customization? What would you like other shoppers to know?"></textarea>
            </div>
          </div>

          <!-- Photo Upload Dropzone Section -->
          <div class="review-upload-section" style="margin-bottom: 16px;">
            <label style="display: block; font-size: 0.8125rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--charcoal-ink); margin-bottom: 6px;">
              Add Customer Photos (Optional, up to 5 photos)
            </label>
            <div class="review-dropzone" id="reviewDropzone">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color: var(--bronze-gold); margin-bottom: 6px;">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              <div class="dropzone-text">
                <strong>Drag &amp; drop photos here</strong> or browse from device
              </div>
              <div class="dropzone-sub" id="dropzoneStatusText">Supports JPG, PNG, WebP (auto-optimized)</div>
              
              <div class="dropzone-actions-row" onclick="event.stopPropagation()">
                <label class="btn-dropzone-pick" for="reviewPhotoInput" onclick="event.stopPropagation()">
                  Choose Photos
                </label>
                <label class="btn-dropzone-camera" for="reviewCameraInput" onclick="event.stopPropagation()">
                  📷 Open Camera
                </label>
              </div>

              <input type="file" id="reviewPhotoInput" accept="image/jpeg,image/png,image/webp" multiple style="display:none;" onchange="GravoraReviews.handleFilesAdded(this.files)">
              <input type="file" id="reviewCameraInput" accept="image/jpeg,image/png,image/webp" capture="environment" style="display:none;" onchange="GravoraReviews.handleFilesAdded(this.files)">
            </div>

            <div id="photoUploadProgress" class="upload-progress-text" style="display: none; font-size: 0.8125rem; color: var(--bronze-gold); font-weight: 600; text-align: center; margin-top: 8px;"></div>
            <div class="selected-photos-grid" id="selectedPhotosPreviewContainer" style="display: none;"></div>

            <!-- Photo Display Consent Checkbox -->
            <div id="reviewPhotoConsentBlock" class="photo-consent-block" style="display: none; margin-top: 10px; background: var(--sand-soft); padding: 10px 12px; border-radius: var(--radius-sm);">
              <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 0.75rem; color: var(--charcoal-ink); cursor: pointer; line-height: 1.4;">
                <input type="checkbox" name="photo_consent" id="photoConsentCheckbox" style="margin-top: 2px;">
                <span>I confirm these photos are authentic and grant Gravora permission to display them on the website and catalog.</span>
              </label>
            </div>
          </div>

          <div style="background: var(--sand-soft); padding: 10px 14px; border-radius: var(--radius-sm); font-size: 0.75rem; color: var(--gray-brown-muted); margin-bottom: 16px; line-height: 1.45;">
            🔒 <b>Moderated &amp; Verified Community:</b> Submitted reviews are verified to ensure authentic customer feedback. Photos are stored securely in cloud storage.
          </div>

          <button class="btn btn-primary btn-block btn-lg" type="submit" id="writeReviewSubmitBtn">
            Submit Review
          </button>
        </form>
      </div>
    </div>

    <!-- Expandable Fullscreen Customer Photo Lightbox Modal -->
    <div class="review-lightbox-modal" id="reviewLightboxModal" onclick="GravoraReviews.closeLightbox()">
      <button class="lb-close-btn" onclick="GravoraReviews.closeLightbox()" aria-label="Close fullscreen lightbox">&times;</button>
      <button class="lb-nav-btn lb-prev-btn" id="lightboxPrevBtn" onclick="event.stopPropagation(); GravoraReviews.prevLightbox()" aria-label="Previous photo">&#10094;</button>
      <button class="lb-nav-btn lb-next-btn" id="lightboxNextBtn" onclick="event.stopPropagation(); GravoraReviews.nextLightbox()" aria-label="Next photo">&#10095;</button>
      <div class="lb-content-wrap" onclick="event.stopPropagation()">
        <img class="lb-main-image" id="lightboxMainImage" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E" alt="Customer review photo" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'1\' height=\'1\'%3E%3C/svg%3E';">
        <div class="lb-info-bar">
          <div id="lightboxCaption"></div>
          <div class="lb-counter" id="lightboxCounter"></div>
        </div>
      </div>
    </div>

    <!-- Fullscreen Generic Image Viewer Modal -->
    <div class="image-modal-viewer" id="imageViewerModal" onclick="this.classList.remove('active')">
      <span class="image-modal-close" aria-label="Close viewer">&times;</span>
      <img class="image-modal-img" id="imageViewerImg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E" alt="Enlarged product view" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'1\' height=\'1\'%3E%3C/svg%3E';">
    </div>

    <!-- Floating WhatsApp Assistant Button -->
    <a class="floating-wa-pill" href="#" onclick="GravoraApp.openGeneralEnquiry(); return false;" aria-label="Chat with Gravora on WhatsApp">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
        <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.101-.476-.15-.677.15-.2.3-.778.978-.954 1.179-.176.2-.351.226-.652.075-1.579-.787-2.616-1.404-3.66-3.197-.277-.476.277-.442.793-1.474.088-.176.044-.326-.022-.476-.067-.15-.678-1.631-.93-2.235-.244-.588-.493-.508-.677-.518-.175-.008-.376-.01-.577-.01-.2 0-.527.075-.803.376-.276.301-1.054 1.03-1.054 2.511s1.079 2.912 1.229 3.113c.151.2 2.124 3.243 5.146 4.549.718.311 1.279.497 1.716.636.722.23 1.379.197 1.9.12.58-.088 1.78-.727 2.031-1.43.25-.702.25-1.304.175-1.43-.075-.126-.276-.201-.577-.351z"/>
      </svg>
      <span class="floating-wa-text">WhatsApp Order / Enquiry</span>
    </a>
    """

def get_shared_footer(base_path=''):
    return f"""
    <footer class="site-footer">
      <div class="wrap">
        <div class="footer-grid">
          <div class="footer-brand">
            <img src="{base_path}assets/gravora-logo.png" alt="GRAVORA">
            <p>Personalized gifts, creative decor, and custom engravings across wood, leather, stone, slate, cork, and compatible coated metals.</p>
            <p style="margin-top: 12px; font-weight: 700; color: #fff;">CRAFTED TO LEAVE A MARK.</p>
          </div>
          <div class="footer-col">
            <h4>Shop Catalog</h4>
            <ul>
              <li><a href="{base_path}products/">All Creations</a></li>
              <li><a href="{base_path}products/?cat=personalized-gifts">Personalized Keepsakes</a></li>
              <li><a href="{base_path}products/?cat=keychains-tags">Keychains & Tags</a></li>
              <li><a href="{base_path}products/?cat=3d-models-diy-kits">3D Laser-Cut Models</a></li>
              <li><a href="{base_path}products/?cat=desk-essentials">Desk Nameplates & Docks</a></li>
              <li><a href="{base_path}products/?cat=coasters">Coaster Sets & Bookmarks</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Customer Care</h4>
            <ul>
              <li><a href="#" onclick="GravoraApp.openModal('policyModal'); return false;">How WhatsApp Ordering Works</a></li>
              <li><a href="#" onclick="GravoraApp.openModal('policyModal'); return false;">Shipping & Delivery Guidelines</a></li>
              <li><a href="#" onclick="GravoraApp.openModal('policyModal'); return false;">Custom Orders & File Guidelines</a></li>
              <li><a href="#" onclick="GravoraApp.openModal('policyModal'); return false;">Returns & Replacements</a></li>
              <li><a href="#" onclick="GravoraApp.openModal('policyModal'); return false;">Privacy & Terms</a></li>
              <li><a href="{base_path}admin/" target="_blank" style="color: #e5b364; font-weight: 600;">🔒 Admin Review Hub</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Contact & Workshop</h4>
            <ul>
              <li style="color: #c9b9a8;">WhatsApp: <a href="https://wa.me/917447444973" target="_blank" style="color: #69f0ae; font-weight: 700;">+91 74474 44973</a></li>
              <li style="color: #c9b9a8;">Email: <a href="mailto:gravora01@gmail.com">gravora01@gmail.com</a></li>
              <li style="color: #c9b9a8;">Craft Studio: Maharashtra, India</li>
              <li style="margin-top: 10px;">
                <a class="btn btn-whatsapp btn-sm" href="#" onclick="GravoraApp.openGeneralEnquiry(); return false;">Chat with us on WhatsApp ↗</a>
              </li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <div>
            © <span class="copyright-year">2026</span> GRAVORA. All rights reserved. Handcrafted in India.
          </div>
          <div>
            Ordering Model: Account-free direct WhatsApp order request. No online payment collected on site.
          </div>
        </div>
      </div>
    </footer>
    """

print('Loaded template partials successfully!')
