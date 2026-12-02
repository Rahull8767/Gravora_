import json
import os
import html
from build_page_templates import get_shared_header, get_shared_footer, get_shared_drawers_and_modals

def load_webp_map():
    map_path = os.path.join(os.path.dirname(__file__), 'data', 'image-webp-map.json')
    if os.path.exists(map_path):
        with open(map_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {}

with open('data/products.json', 'r', encoding='utf-8') as f:
    db = json.load(f)

products = db['products']
categories = db['categories']
materials = db['materials']

# Canonical mapping of category name to category filter slug
cat_name_to_id = {c['name']: c['id'] for c in categories}

def render_product_card(p, base_path=''):
    primary_img = p['images'][0]['url'] if p['images'] else 'assets/hero-multi-material.jpg'
    
    badge_html = '<span class="badge badge-available">Available</span>'
    if p.get('isPersonalizable'):
        badge_html += ' <span class="badge badge-custom">Custom</span>'

    # Clean short price note
    raw_note = p.get('priceNote', 'Starting at')
    if 'Starting' in raw_note or 'Kit' in raw_note:
        price_note = 'From'
    else:
        price_note = raw_note

    review_href = f"{base_path}products/{p['slug']}/#customerReviewsSection"
    rating_html = f"""
    <a href="{review_href}" class="card-rating" data-product-id="{p['id']}" aria-label="No reviews yet" title="No reviews yet">
      <span class="rating-val" style="font-size: 0.75rem; color: var(--bronze-gold); font-weight: 600;">★ No reviews yet</span>
    </a>
    """

    return f"""
    <article class="product-card" data-id="{p['id']}" data-category="{p['category']}" data-material="{p['materialCategory']}" data-price="{p['price']}" data-personalizable="{str(p.get('isPersonalizable', False)).lower()}" data-concept="false">
      <div class="card-media">
        <a href="{base_path}products/{p['slug']}/" aria-label="{html.escape(p['name'])}">
          <img src="{base_path}{primary_img}" alt="{html.escape(p['name'])}" loading="lazy">
        </a>
        <div class="card-badges">
          {badge_html}
        </div>
        <button class="wishlist-toggle" data-slug="{p['slug']}" onclick="GravoraWishlist.toggle('{p['slug']}')" aria-label="Save to wishlist">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="card-body">
        <div class="card-material">{html.escape(p['materialCategory'].upper())}</div>
        <h3 class="card-title">
          <a href="{base_path}products/{p['slug']}/">{html.escape(p['name'])}</a>
        </h3>
        {rating_html}
        <p class="card-desc">{html.escape(p['shortDescription'])}</p>
        <div class="card-price-row">
          <span class="card-price-label">{html.escape(price_note)}:</span>
          <span class="card-price">₹{p['price']}</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-primary btn-sm btn-add-cart" onclick="GravoraCart.addItem(window.GRAVORA_PRODUCTS.find(x => x.id === '{p['id']}'))">
            Add to Cart
          </button>
          <a href="{base_path}products/{p['slug']}/" class="btn btn-ghost btn-sm btn-view-details">
            Details →
          </a>
        </div>
      </div>
    </article>
    """

# ==============================================================================
# 1. GENERATE HOMEPAGE (index.html)
# ==============================================================================
def generate_homepage():
    featured_cards = "".join([render_product_card(p, '') for p in products[:8]])
    all_products_cards = "".join([render_product_card(p, '') for p in products])
    
    # Category cards with rich duo-tone artisanal SVG icons
    cat_icons = {
        'personalized-gifts': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect class="ico-accent" x="4" y="12" width="16" height="10" rx="1" fill="rgba(212,154,55,0.22)" stroke="none"></rect><polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5" rx="1"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg>',
        'keychains-tags': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle class="ico-accent" cx="7.5" cy="15.5" r="5.5" fill="rgba(212,154,55,0.22)"></circle><circle cx="7.5" cy="15.5" r="2" fill="currentColor" stroke="none"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>',
        'photo-frames': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2.5"></rect><path class="ico-accent" d="M21 15l-5-5L5 21h14a2 2 0 0 0 2-2v-4z" fill="rgba(212,154,55,0.24)" stroke="none"></path><circle cx="8.5" cy="8.5" r="1.5"></circle><path d="m21 15-5-5L5 21"></path></svg>',
        'little-worlds-3d-art': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path class="ico-accent" d="M12 2L4 7v2h16V7l-8-5z" fill="rgba(212,154,55,0.25)"></path><path d="M6 9v10"></path><path d="M10 9v10"></path><path d="M14 9v10"></path><path d="M18 9v10"></path><path d="M3 22h18"></path><rect class="ico-accent" x="4" y="19" width="16" height="3" fill="rgba(212,154,55,0.2)"></rect></svg>',
        '3d-models-diy-kits': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path class="ico-accent" d="M12 2l8 4.5v5L12 16l-8-4.5v-5L12 2z" fill="rgba(212,154,55,0.22)" stroke="none"></path><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>',
        'home-decor': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path class="ico-accent" d="M5 9.5L12 3l7 6.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V9.5z" fill="rgba(212,154,55,0.2)" stroke="none"></path><path d="M3 10.5L12 3l9 7.5"></path><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path><path d="M9.5 21v-6a2.5 2.5 0 0 1 5 0v6"></path></svg>',
        'desk-essentials': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path class="ico-accent" d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" fill="rgba(212,154,55,0.22)"></path><path d="m12 19 7-7 3 3-7 7-3-3z"></path><path d="m2 2 7.586 7.586"></path><circle cx="11" cy="11" r="2"></circle></svg>',
        'coasters': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle class="ico-accent" cx="12" cy="12" r="9" fill="rgba(212,154,55,0.2)"></circle><circle cx="12" cy="12" r="5"></circle><path d="M12 3v4"></path><path d="M12 17v4"></path><path d="M3 12h4"></path><path d="M17 12h4"></path></svg>',
        'leather-accessories': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path class="ico-accent" d="M3 7h17a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V7z" fill="rgba(212,154,55,0.2)" stroke="none"></path><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"></path><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"></path></svg>',
        'business-corporate-gifts': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect class="ico-accent" x="2" y="7" width="20" height="14" rx="2" fill="rgba(212,154,55,0.22)"></rect><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"></path><path d="M2 13h20"></path></svg>'
    }
    
    cat_cards_html = ""
    for c in categories[1:]:
        icon = cat_icons.get(c['id'], '✨')
        cat_cards_html += f"""
        <a class="category-card" href="products/?cat={c['id']}">
          <div class="category-icon">{icon}</div>
          <div class="category-name">{html.escape(c['name'])}</div>
          <div class="category-count">{html.escape(c['description'])}</div>
        </a>
        """

    # Material cards
    mat_cards_html = ""
    for m in materials[1:]:
        mat_cards_html += f"""
        <a class="material-card" href="products/?mat={m['id']}">
          <div class="material-info">
            <div class="material-title">{html.escape(m['name'])}</div>
            <div class="material-subtitle">{html.escape(m['badge'])}</div>
          </div>
        </a>
        """

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GRAVORA — Crafted to Leave a Mark | Handcrafted Personalized Gifts & Laser Crafts</title>
  <meta name="description" content="Discover handcrafted personalized gifts, custom engravings, 3D laser-cut models, desk accessories, and decor in wood, leather, slate, acrylic and cork. Pan-India WhatsApp ordering.">
  <link rel="canonical" href="https://rahull8767.github.io/Gravora_/">
  <meta property="og:title" content="GRAVORA — Crafted to Leave a Mark">
  <meta property="og:description" content="Discover handcrafted personalized gifts, custom engravings, 3D wooden models, and desk accessories. Order directly on WhatsApp.">
  <meta property="og:image" content="assets/hero-multi-material.jpg">
  <meta property="og:type" content="website">

  <!-- Google Fonts: Plus Jakarta Sans & Cormorant Garamond -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  
  <link rel="stylesheet" href="css/styles.css?v=20261202_v14">
  <link rel="stylesheet" href="css/responsive.css?v=20261202_v14">
  <script>window.GRAVORA_BASE_PATH = '';</script>
  <script src="data/products.js?v=20261202_v14"></script>
  <script src="js/cart.js?v=20261202_v14"></script>
  <script src="js/wishlist.js?v=20261202_v14"></script>
  <script src="js/delivery.js?v=20261202_v14"></script>
  <script src="js/app.js?v=20261202_v14"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="js/supabase-config.js?v=20261202_v14"></script>
  <script src="js/catalog-sync.js?v=20261202_v14"></script>
  <script src="js/reviews.js?v=20261202_v14"></script>
</head>
<body>
  {get_shared_header('')}

  <main>
    <!-- HERO SECTION -->
    <section class="hero-section wrap">
      <div class="hero-grid">
        <div class="hero-text">
          <div class="hero-eyebrow">
            <span>✦ Handcrafted Personalization & Laser Arts</span>
          </div>
          <h1 class="hero-title">
            Little Details.<br>
            <em>Lasting Impressions.</em>
          </h1>
          <p class="hero-desc">
            Discover thoughtful gifts, personalized keepsakes, and beautifully crafted creations from Gravora — tailored in fine wood, leather, stone, acrylic, and cork.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="#shop">Shop Collection →</a>
            <a class="btn btn-secondary btn-lg" href="#signature">Explore Little Worlds</a>
          </div>
          <div class="hero-badges-row">
            <div class="hero-badge-item">
              <div class="hero-badge-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.9 5.8h6.1l-4.9 3.6 1.9 5.8-5-3.6-5 3.6 1.9-5.8-4.9-3.6h6.1z"></path></svg>
              </div>
              <span>Custom Names &amp; Dates</span>
            </div>
            <div class="hero-badge-item">
              <div class="hero-badge-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 19 9 12 22 5 9 12 2"></polygon></svg>
              </div>
              <span>Creality Falcon A1C Precision</span>
            </div>
            <div class="hero-badge-item">
              <div class="hero-badge-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
              </div>
              <span>Direct WhatsApp Ordering</span>
            </div>
            <a href="#homeReviewsSection" class="hero-badge-item" style="text-decoration: none; border-bottom: 1px dashed var(--bronze-gold); padding-bottom: 2px;">
              <div class="hero-badge-icon">
                <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              </div>
              <span>Customer Reviews ↓</span>
            </a>
          </div>
        </div>

        <div class="hero-image-wrap">
          <img class="hero-main-img" src="assets/hero-multi-material.jpg" alt="Handcrafted multi-material creations by Gravora">
          <div class="hero-floating-card">
            <strong>Boutique Luxury Identity</strong>
            <span>Hand-finished assembly, laser precision & transparent pricing.</span>
          </div>
        </div>
      </div>
    </section>

    <!-- SHOP BY CATEGORY -->
    <section class="section-padding section-white">
      <div class="wrap">
        <div class="section-header">
          <span class="eyebrow">Explore Collections</span>
          <h2>Shop by Category</h2>
          <p>Find the perfect handcrafted piece tailored for your home, desk, or cherished memories.</p>
        </div>
        <div class="categories-grid">
          {cat_cards_html}
        </div>
      </div>
    </section>

    <!-- SIGNATURE COLLECTION: "LITTLE WORLDS. BIG STORIES." -->
    <section class="wrap" id="signature">
      <div class="signature-banner">
        <div class="signature-content">
          <span style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.16em; color: #e8c49e; font-weight: 700;">Signature Line</span>
          <h2>Little Worlds. Big Stories.</h2>
          <p>
            Experience our flagship multi-layered 3D laser-cut artworks, interlocking architectural models, and miniature mandir temples. Engineered for interlocking precision without messy adhesives.
          </p>
          <div class="signature-features">
            <div class="signature-feat-item">✔ 3D Interlocking Puzzle Kits</div>
            <div class="signature-feat-item">✔ Sacred Architecture Mandirs</div>
            <div class="signature-feat-item">✔ Multi-Layered Mountain Art</div>
            <div class="signature-feat-item">✔ Sustainable Birch Timber</div>
          </div>
          <a class="btn btn-whatsapp" href="products/?cat=little-worlds-3d-art">
            Explore 3D Art Collection →
          </a>
        </div>
        <div class="signature-preview-grid">
          <img src="assets/wooden-vintage-roadster.png" alt="3D Wooden Roadster">
          <img src="assets/intricate-wooden-mandir-om-detail.png" alt="Intricate Wooden Mandir">
          <img src="assets/wooden-classic-motorcycle.png" alt="3D Wooden Motorcycle">
          <img src="assets/laser-cut-wooden-mountain-clock.png" alt="Wooden Mountain Clock">
        </div>
      </div>
    </section>

    <!-- FEATURED PRODUCTS & GIFT COLLECTIONS -->
    <section class="section-padding" id="shop">
      <div class="wrap">
        <div class="section-header">
          <span class="eyebrow">Curated Creations</span>
          <h2>Featured Products</h2>
          <p>Honest pricing, authentic materials, and direct WhatsApp order requests.</p>
        </div>

        <!-- Gift Filter Tabs -->
        <div class="gift-tabs">
          <button class="gift-tab active" onclick="filterHomeProducts('all', this)">All Featured</button>
          <button class="gift-tab" onclick="filterHomeProducts('under-299', this)">Gifts Under ₹299</button>
          <button class="gift-tab" onclick="filterHomeProducts('under-499', this)">Gifts Under ₹499</button>
          <button class="gift-tab" onclick="filterHomeProducts('personalized', this)">Personalized Gifts</button>
          <button class="gift-tab" onclick="filterHomeProducts('home-desk', this)">Home & Desk Decor</button>
          <button class="gift-tab" onclick="filterHomeProducts('premium', this)">Premium Handcrafted</button>
        </div>

        <div class="product-grid" id="homeProductGrid">
          {all_products_cards}
        </div>

        <div style="text-align: center; margin-top: 40px;">
          <a href="products/" class="btn btn-primary btn-lg">View Entire Catalog ({len(products)} Products) →</a>
        </div>
      </div>
    </section>

    <!-- OVERALL STORE CUSTOMER REVIEWS -->
    <section class="section-padding" id="homeReviewsSection">
      <div class="wrap">
        <div id="homeAllReviewsContainer"></div>
      </div>
    </section>

    <!-- MULTI-MATERIAL SHOWCASE -->
    <section class="section-padding section-white" id="materials">
      <div class="wrap">
        <div class="section-header">
          <span class="eyebrow">Material Mastery</span>
          <h2>Crafted Across Materials</h2>
          <p>Gravora is not limited to wood. We explore high-contrast laser marking across multiple authentic materials.</p>
        </div>
        <div class="materials-strip">
          <div class="material-card">
            <img class="material-img" src="assets/wood.jpg" alt="Wood material">
            <div class="material-info">
              <div class="material-title">Natural Timber</div>
              <div class="material-subtitle">Walnut, Birch & Pine</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/engraved-mountain-landscape-keychain.png" alt="Leather material">
            <div class="material-info">
              <div class="material-title">Genuine Leather</div>
              <div class="material-subtitle">Key Loops & Tags</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/stone.jpg" alt="Slate material">
            <div class="material-info">
              <div class="material-title">Slate & Stone</div>
              <div class="material-subtitle">Laser-Etched Coasters</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/gravora-cork-coaster-bookmark-set.png" alt="Cork material">
            <div class="material-info">
              <div class="material-title">Renewable Cork</div>
              <div class="material-subtitle">Coasters & Bookmarks</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/gravora-thank-you-display-stand.png" alt="Acrylic material">
            <div class="material-info">
              <div class="material-title">Cast Acrylic</div>
              <div class="material-subtitle">QR Signs & Plaques</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/engraved-gravora-black-metal-card.png" alt="Metal material">
            <div class="material-info">
              <div class="material-title">Coated Metal</div>
              <div class="material-subtitle">Anodized Aluminium</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CORPORATE & BUSINESS GIFTING -->
    <section class="section-padding" id="business">
      <div class="wrap">
        <div class="story-grid">
          <div>
            <span class="eyebrow" style="color: var(--bronze-gold); font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em;">For Brands, Cafes & Teams</span>
            <h2 style="font-size: clamp(2rem, 3vw, 2.75rem); margin: 12px 0 16px;">Elevate Your Brand With Laser Craftsmanship</h2>
            <p style="color: var(--gray-brown-muted); font-size: 1.0625rem; line-height: 1.65; margin-bottom: 20px;">
              From sleek contactless QR code menu stands for modern cafes to laser-etched black metal cards and custom-branded corporate gift boxes. We fulfill boutique small-batch orders with custom logo vector engraving.
            </p>
            <ul style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; font-weight: 600; font-size: 0.9375rem;">
              <li>✔ Tabletop Café QR Stands</li>
              <li>✔ Custom Branded Coasters</li>
              <li>✔ Executive Desk Nameplates</li>
              <li>✔ Black Metal Membership Cards</li>
              <li>✔ Employee Appreciation Plaques</li>
              <li>✔ Event Keepsake Keychains</li>
            </ul>
            <button class="btn btn-whatsapp" onclick="GravoraApp.openGeneralEnquiry('Hello Gravora! I am enquiring about a business / corporate bulk order. Please share options and quotation.');">
              Request a Bulk Quote on WhatsApp ↗
            </button>
          </div>
          <div class="story-img-wrap">
            <img src="assets/gravora-thank-you-display-stand.png" alt="Gravora Corporate Display Stand">
          </div>
        </div>
      </div>
    </section>

    <!-- OUR STORY -->
    <section class="section-padding section-white" id="about">
      <div class="wrap">
        <div class="story-grid" style="grid-template-columns: 1fr 1.1fr;">
          <div class="story-img-wrap">
            <img src="assets/warm-wooden-craft-collection.png" alt="Gravora Handcrafted Studio Collection">
          </div>
          <div class="story-content">
            <span class="eyebrow" style="color: var(--bronze-gold); font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em;">Our Story & Workshop</span>
            <h2>Objects Become Meaningful When They're Personal.</h2>
            <p>
              Gravora was founded in India with a singular creative obsession: transforming raw natural materials into timeless, personal keepsakes that leave a genuine mark.
            </p>
            <p>
              Operating with an in-house <strong>Creality Falcon A1C (10W blue diode laser)</strong> with a precise ~150 × 150 mm laser bed, every product is cut, raster-etched, hand-sanded, and inspected in our workshop.
            </p>
            <p>
              We believe in honest craft: no misleading MRPs, no fake review counts, and no automated payment friction. You explore our storefront, select your options, and finalize everything personally with us on WhatsApp.
            </p>
            <p style="font-family: 'Cormorant Garamond', 'Playfair Display', serif; font-style: italic; color: var(--walnut-deep); font-size: 1.35rem; font-weight: 600;">
              "Crafted to Leave a Mark."
            </p>
          </div>
        </div>

        <!-- Trust Badges Grid -->
        <div class="trust-features-grid">
          <div class="trust-item">
            <div class="trust-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="4"></circle><line x1="12" y1="2" x2="12" y2="5"></line><line x1="12" y1="19" x2="12" y2="22"></line><line x1="2" y1="12" x2="5" y2="12"></line><line x1="19" y1="12" x2="22" y2="12"></line></svg>
            </div>
            <div class="trust-title">0.08mm Laser Precision</div>
            <div class="trust-desc">Clean, razor-sharp vector cutting and photo dithering on select timber blanks.</div>
          </div>
          <div class="trust-item">
            <div class="trust-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>
            </div>
            <div class="trust-title">Sustainable Blanks</div>
            <div class="trust-desc">Grade-A birch plywood, American walnut, natural cork, and non-toxic finishes.</div>
          </div>
          <div class="trust-item">
            <div class="trust-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
            </div>
            <div class="trust-title">Pan-India Courier</div>
            <div class="trust-desc">Carefully padded, shock-proof packaging with courier tracking to your PIN.</div>
          </div>
          <div class="trust-item">
            <div class="trust-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
            </div>
            <div class="trust-title">Personal Attention</div>
            <div class="trust-desc">Direct conversation on WhatsApp to verify every customization.</div>
          </div>
        </div>
      </div>
    </section>
  </main>

  {get_shared_footer('')}
  {get_shared_drawers_and_modals('')}

  <script>
    function filterHomeProducts(filter, btn) {{
      document.querySelectorAll('.gift-tab').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');

      const cards = document.querySelectorAll('#homeProductGrid .product-card');
      const allP = window.GRAVORA_PRODUCTS || [];

      cards.forEach(card => {{
        const id = card.dataset.id;
        const p = allP.find(x => x.id === id);
        if (!p) return;

        let match = false;
        if (filter === 'all') match = true;
        else if (filter === 'under-299') match = p.price <= 299;
        else if (filter === 'under-499') match = p.price <= 499;
        else if (filter === 'personalized') match = p.isPersonalizable === true;
        else if (filter === 'home-desk') match = p.categories.includes('Home Decor') || p.categories.includes('Desk Essentials');
        else if (filter === 'premium') match = p.price >= 699;

        card.style.display = match ? 'flex' : 'none';
      }});

      // Auto-scroll up to the top of the products grid so matching items are immediately visible
      const grid = document.getElementById('homeProductGrid');
      if (grid) {{
        const header = document.querySelector('.main-header');
        const offset = (header ? header.offsetHeight : 58) + 60;
        const pos = grid.getBoundingClientRect().top + window.pageYOffset - offset;
        if (window.pageYOffset > pos + 80) {{
          window.scrollTo({{ top: Math.max(0, pos), behavior: 'smooth' }});
        }}
      }}
    }}

    document.addEventListener('DOMContentLoaded', () => {{
      if (window.GravoraReviews) {{
        window.GravoraReviews.syncProductRatings();
        window.GravoraReviews.renderAllStoreReviewsSection('homeAllReviewsContainer');
      }}
    }});
  </script>
</body>
</html>
"""
    with open('index.html', 'w', encoding='utf-8') as f:
        f.write(html_content)
    print('Generated index.html successfully!')

generate_homepage()

# ==============================================================================
# 2. GENERATE CATALOG LISTING PAGE (products/index.html)
# ==============================================================================
def generate_catalog_page():
    os.makedirs('products', exist_ok=True)
    
    product_cards_html = "".join([render_product_card(p, '../') for p in products])

    cat_options = "".join([f'<label class="filter-option-label"><input type="checkbox" name="category" value="{c["id"]}"> {html.escape(c["name"])}</label>' for c in categories[1:]])
    mat_options = "".join([f'<label class="filter-option-label"><input type="checkbox" name="material" value="{m["id"]}"> {html.escape(m["name"])}</label>' for m in materials[1:]])

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>All Handcrafted Products & Personalized Gifts — GRAVORA</title>
  <meta name="description" content="Explore Gravora's full catalog of personalized gifts, 3D laser-cut wooden models, executive desk nameplates, drink coasters and decor.">
  <link rel="canonical" href="https://rahull8767.github.io/Gravora_/products/">
  
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  
  <link rel="stylesheet" href="../css/styles.css?v=20261202_v14">
  <link rel="stylesheet" href="../css/responsive.css?v=20261202_v14">
  <script>window.GRAVORA_BASE_PATH = '../';</script>
  <script src="../data/products.js?v=20261202_v14"></script>
  <script src="../js/cart.js?v=20261202_v14"></script>
  <script src="../js/wishlist.js?v=20261202_v14"></script>
  <script src="../js/delivery.js?v=20261202_v14"></script>
  <script src="../js/app.js?v=20261202_v14"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="../js/supabase-config.js?v=20261202_v14"></script>
  <script src="../js/catalog-sync.js?v=20261202_v14"></script>
  <script src="../js/reviews.js?v=20261202_v14"></script>
</head>
<body>
  {get_shared_header('../')}

  <main class="wrap">
    <!-- Breadcrumbs -->
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="../index.html">Home</a>
      <span>/</span>
      <span>Shop Catalog</span>
    </nav>

    <div class="catalog-layout">
      <!-- Desktop & Mobile Filters Sidebar -->
      <aside class="filters-sidebar" id="filtersSidebar" aria-label="Catalog filters">
        <div class="filters-drawer-header">
          <div class="filters-drawer-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
            </svg>
            <span>Filters &amp; Sort</span>
          </div>
          <div class="filters-drawer-header-actions">
            <button class="clear-filters-btn" onclick="clearAllFilters()">Clear All</button>
            <button class="filters-close-btn" onclick="closeFilterDrawer()" aria-label="Close filters">✕</button>
          </div>
        </div>

        <div class="filters-drawer-body">
          <!-- Category Filter -->
          <div class="filter-group">
            <div class="filter-group-title">Categories</div>
            <div class="filter-options" id="categoryFilterOptions">
              {cat_options}
            </div>
          </div>

          <!-- Material Filter -->
          <div class="filter-group">
            <div class="filter-group-title">Material</div>
            <div class="filter-options" id="materialFilterOptions">
              {mat_options}
            </div>
          </div>

          <!-- Price Range Filter -->
          <div class="filter-group">
            <div class="filter-group-title">Price Range</div>
            <div class="filter-options">
              <label class="filter-option-label"><input type="radio" name="price" value="all" checked> Any Price</label>
              <label class="filter-option-label"><input type="radio" name="price" value="under-299"> Under ₹299</label>
              <label class="filter-option-label"><input type="radio" name="price" value="300-500"> ₹300 – ₹500</label>
              <label class="filter-option-label"><input type="radio" name="price" value="above-500"> Above ₹500</label>
            </div>
          </div>

          <!-- Customization Filter -->
          <div class="filter-group">
            <div class="filter-group-title">Special Options</div>
            <div class="filter-options">
              <label class="filter-option-label"><input type="checkbox" name="customizable" value="true"> Customizable Only</label>
              <label class="filter-option-label"><input type="checkbox" name="ready" value="true"> Ready-to-Order Stock</label>
            </div>
          </div>
        </div>

        <div class="filters-drawer-footer">
          <button class="btn btn-ghost btn-sm" onclick="clearAllFilters()">Reset</button>
          <button class="btn btn-primary btn-sm" id="applyFilterDrawerBtn" onclick="applyFiltersAndScrollTop()" style="flex: 1;">
            Apply Filters (<span id="filterApplyCount">{len(products)}</span>)
          </button>
        </div>
      </aside>

      <!-- Products Grid & Controls -->
      <section class="catalog-main">
        <div class="catalog-toolbar">
          <div class="results-count">
            Showing <b id="displayedCount">{len(products)}</b> creations
            <span id="activeFilterDesc" style="color: var(--bronze-gold); margin-left: 8px; font-weight: 600;"></span>
          </div>

          <div style="display: flex; gap: 10px; align-items: center;">
            <button class="mobile-filter-btn" onclick="openFilterDrawer()">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
              </svg>
              <span>Filter</span>
            </button>

            <div class="catalog-sort">
              <label for="sortSelect">Sort:</label>
              <select class="sort-select" id="sortSelect" onchange="sortCatalogProducts(this.value)">
                <option value="featured">Featured First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name-az">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        <div class="product-grid" id="catalogProductGrid">
          {product_cards_html}
        </div>

        <div class="empty-catalog" id="emptyCatalogState" style="display: none;">
          <h3>No matching products found</h3>
          <p>Try clearing some filters or searching with different keywords.</p>
          <button class="btn btn-primary" onclick="clearAllFilters()">Clear All Filters</button>
        </div>
      </section>
    </div>
  </main>

  {get_shared_footer('../')}
  {get_shared_drawers_and_modals('../')}

  <script>
    function openFilterDrawer() {{
      const sidebar = document.getElementById('filtersSidebar');
      const backdrop = document.getElementById('drawerBackdrop');
      if (sidebar) sidebar.classList.add('active');
      if (backdrop) backdrop.classList.add('active');
      document.body.style.overflow = 'hidden';
      updateFilterApplyCount();
    }}

    function closeFilterDrawer() {{
      const sidebar = document.getElementById('filtersSidebar');
      const backdrop = document.getElementById('drawerBackdrop');
      if (sidebar) sidebar.classList.remove('active');
      if (backdrop) backdrop.classList.remove('active');
      document.body.style.overflow = '';
    }}

    function scrollToProductsTop() {{
      const target = document.querySelector('.catalog-toolbar') || document.getElementById('catalogProductGrid');
      if (target) {{
        const header = document.querySelector('.main-header');
        const catBar = document.querySelector('.category-nav-bar');
        const hOffset = (header ? header.offsetHeight : 58) + ((catBar && getComputedStyle(catBar).display !== 'none') ? catBar.offsetHeight : 0) + 10;
        const targetPos = target.getBoundingClientRect().top + window.pageYOffset - hOffset;
        window.scrollTo({{ top: Math.max(0, targetPos), behavior: 'smooth' }});
      }}
    }}

    function applyFiltersAndScrollTop() {{
      applyCatalogFilters(false);
      closeFilterDrawer();
      setTimeout(scrollToProductsTop, 120);
    }}

    function updateFilterApplyCount() {{
      const selectedCats = Array.from(document.querySelectorAll('input[name="category"]:checked')).map(cb => cb.value);
      const selectedMats = Array.from(document.querySelectorAll('input[name="material"]:checked')).map(cb => cb.value);
      const priceFilter = document.querySelector('input[name="price"]:checked')?.value || 'all';
      const customOnly = document.querySelector('input[name="customizable"]')?.checked || false;
      const readyOnly = document.querySelector('input[name="ready"]')?.checked || false;

      const allP = window.GRAVORA_PRODUCTS || [];
      let count = 0;
      allP.forEach(p => {{
        let match = true;
        if (selectedCats.length > 0) {{
          const pCatSlugs = p.categories.map(c => c.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
          const pPrimarySlug = p.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          if (!selectedCats.some(c => pCatSlugs.includes(c) || pPrimarySlug === c)) match = false;
        }}
        if (match && selectedMats.length > 0) {{
          if (!selectedMats.includes(p.materialCategory)) match = false;
        }}
        if (match && priceFilter !== 'all') {{
          if (priceFilter === 'under-299' && p.price > 299) match = false;
          else if (priceFilter === '300-500' && (p.price < 300 || p.price > 500)) match = false;
          else if (priceFilter === 'above-500' && p.price <= 500) match = false;
        }}
        if (match && customOnly && !p.isPersonalizable) match = false;
        if (match && readyOnly && p.status === 'Made to Order') match = false;
        if (match) count++;
      }});

      const btnCount = document.getElementById('filterApplyCount');
      if (btnCount) btnCount.textContent = count;
    }}

    // URL Query Parameter Parsing for Category / Search / Material
    document.addEventListener('DOMContentLoaded', () => {{
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get('cat');
      const matParam = params.get('mat');
      const qParam = params.get('q');

      if (catParam) {{
        const cb = document.querySelector(`input[name="category"][value="${{catParam}}"]`);
        if (cb) cb.checked = true;
      }}
      if (matParam) {{
        const cb = document.querySelector(`input[name="material"][value="${{matParam}}"]`);
        if (cb) cb.checked = true;
      }}
      if (qParam) {{
        const searchInputs = document.querySelectorAll('.search-input');
        searchInputs.forEach(i => i.value = qParam);
      }}

      updateFilterApplyCount();
      applyCatalogFilters(false);

      if (window.GravoraReviews) {{
        window.GravoraReviews.syncProductRatings();
      }}

      // Listen for filter changes to update live count and auto-filter on desktop
      document.querySelectorAll('#filtersSidebar input').forEach(input => {{
        input.addEventListener('change', () => {{
          updateFilterApplyCount();
          if (window.innerWidth > 992) {{
            applyCatalogFilters(true);
          }}
        }});
      }});
    }});

    function applyCatalogFilters(autoScroll) {{
      const params = new URLSearchParams(window.location.search);
      const query = (params.get('q') || '').toLowerCase().trim();

      const selectedCats = Array.from(document.querySelectorAll('input[name="category"]:checked')).map(cb => cb.value);
      const selectedMats = Array.from(document.querySelectorAll('input[name="material"]:checked')).map(cb => cb.value);
      const priceFilter = document.querySelector('input[name="price"]:checked')?.value || 'all';
      const customOnly = document.querySelector('input[name="customizable"]')?.checked || false;
      const readyOnly = document.querySelector('input[name="ready"]')?.checked || false;

      const allP = window.GRAVORA_PRODUCTS || [];
      const cards = document.querySelectorAll('#catalogProductGrid .product-card');
      let visibleCount = 0;

      cards.forEach(card => {{
        const id = card.dataset.id;
        const p = allP.find(x => x.id === id);
        if (!p) return;

        let match = true;

        // Search Query
        if (query.length > 0) {{
          const inName = p.name.toLowerCase().includes(query);
          const inCat = p.category.toLowerCase().includes(query);
          const inMat = p.material.toLowerCase().includes(query);
          const inDesc = p.description.toLowerCase().includes(query);
          const inTags = p.tags && p.tags.some(t => t.toLowerCase().includes(query));
          if (!inName && !inCat && !inMat && !inDesc && !inTags) {{
            match = false;
          }}
        }}

        // Categories
        if (match && selectedCats.length > 0) {{
          const pCatSlugs = p.categories.map(c => c.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
          const pPrimarySlug = p.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          const hasCat = selectedCats.some(c => pCatSlugs.includes(c) || pPrimarySlug === c);
          if (!hasCat) match = false;
        }}

        // Materials
        if (match && selectedMats.length > 0) {{
          if (!selectedMats.includes(p.materialCategory)) {{
            match = false;
          }}
        }}

        // Price
        if (match && priceFilter !== 'all') {{
          if (priceFilter === 'under-299' && p.price > 299) match = false;
          else if (priceFilter === '300-500' && (p.price < 300 || p.price > 500)) match = false;
          else if (priceFilter === 'above-500' && p.price <= 500) match = false;
        }}

        // Customization
        if (match && customOnly && !p.isPersonalizable) match = false;

        // Ready only
        if (match && readyOnly && p.status === 'Made to Order') match = false;

        card.style.display = match ? 'flex' : 'none';
        if (match) visibleCount++;
      }});

      document.getElementById('displayedCount').textContent = visibleCount;
      const emptyState = document.getElementById('emptyCatalogState');
      if (emptyState) emptyState.style.display = visibleCount === 0 ? 'block' : 'none';

      // Update Active filter label
      const descEl = document.getElementById('activeFilterDesc');
      if (descEl) {{
        let desc = [];
        if (query) desc.push(`"${{query}}"`);
        if (selectedCats.length > 0) desc.push(`${{selectedCats.length}} Categories`);
        if (selectedMats.length > 0) desc.push(`${{selectedMats.length}} Materials`);
        descEl.textContent = desc.length > 0 ? `(${{desc.join(' • ')}})` : '';
      }}

      // Auto-scroll up if user was scrolled down
      if (autoScroll) {{
        const target = document.querySelector('.catalog-toolbar');
        if (target) {{
          const header = document.querySelector('.main-header');
          const hOffset = (header ? header.offsetHeight : 58) + 60;
          const pos = target.getBoundingClientRect().top + window.pageYOffset - hOffset;
          if (window.pageYOffset > pos + 80) {{
            window.scrollTo({{ top: Math.max(0, pos), behavior: 'smooth' }});
          }}
        }}
      }}
    }}

    function clearAllFilters() {{
      document.querySelectorAll('#filtersSidebar input[type="checkbox"]').forEach(cb => cb.checked = false);
      const radioAll = document.querySelector('input[name="price"][value="all"]');
      if (radioAll) radioAll.checked = true;

      // Clear search query
      const url = new URL(window.location);
      url.search = '';
      window.history.pushState({{}}, '', url);
      document.querySelectorAll('.search-input').forEach(i => i.value = '');

      updateFilterApplyCount();
      applyCatalogFilters(false);

      if (window.GravoraReviews) {{
        window.GravoraReviews.syncProductRatings();
      }}
      scrollToProductsTop();
    }}

    function sortCatalogProducts(method) {{
      const grid = document.getElementById('catalogProductGrid');
      const cards = Array.from(grid.querySelectorAll('.product-card'));

      cards.sort((a, b) => {{
        const priceA = parseInt(a.dataset.price, 10);
        const priceB = parseInt(b.dataset.price, 10);
        const nameA = a.querySelector('.card-title').textContent.trim();
        const nameB = b.querySelector('.card-title').textContent.trim();

        if (method === 'price-low') return priceA - priceB;
        if (method === 'price-high') return priceB - priceA;
        if (method === 'name-az') return nameA.localeCompare(nameB);
        return 0; // featured default
      }});

      cards.forEach(card => grid.appendChild(card));
      scrollToProductsTop();
    }}
  </script>
</body>
</html>
"""
    with open('products/index.html', 'w', encoding='utf-8') as f:
        f.write(html_content)
    print('Generated products/index.html successfully!')

generate_catalog_page()

# ==============================================================================
# 3. GENERATE INDIVIDUAL PRODUCT DETAIL PAGES (products/<slug>/index.html)
# ==============================================================================
def generate_product_pages():
    for p in products:
        p_dir = os.path.join('products', p['slug'])
        os.makedirs(p_dir, exist_ok=True)

        primary_img = p['images'][0]['url'] if p['images'] else 'assets/hero-multi-material.jpg'
        cat_slug = cat_name_to_id.get(p['category'], p['category'].lower().replace('&', '').strip().replace(' ', '-'))
        
        # Gallery thumbnails HTML
        thumbs_html = ""
        for i, img_obj in enumerate(p['images']):
            active_cls = "active" if i == 0 else ""
            thumbs_html += f"""
            <div class="gallery-thumb {active_cls}" data-index="{i}" onclick="switchPdpImage('../../{img_obj['url']}', this)">
              <img src="../../{img_obj['url']}" alt="{html.escape(img_obj.get('caption', p['name']))}">
            </div>
            """

        # Variant chips HTML
        variants_html = ""
        if p.get('variants') and len(p['variants']) > 1:
            for j, v in enumerate(p['variants']):
                v_active = "active" if j == 0 else ""
                v_img = f"../../{v['image']}" if v.get('image') else ""
                variants_html += f"""
                <button type="button" class="variant-chip {v_active}" data-variant-id="{v['id']}" data-variant-name="{html.escape(v['name'])}" data-offset="{v.get('priceOffset', 0)}" data-img="{v_img}" onclick="selectProductVariant(this)">
                  {html.escape(v['name'])}
                </button>
                """

        # Personalization Form HTML
        personalization_html = ""
        if p.get('isPersonalizable'):
            fields_html = ""
            for field in p.get('personalizationFields', []):
                if field.get('type') == 'info':
                    fields_html += f"""
                    <div class="personalization-photo-note">
                      📷 <strong>Photo Instruction:</strong> {html.escape(field.get('placeholder', ''))}
                    </div>
                    """
                else:
                    fields_html += f"""
                    <div class="personalization-input-group">
                      <label for="custom_{field['id']}">{html.escape(field['label'])}</label>
                      <input type="text" class="personalization-input custom-input" id="custom_{field['id']}" name="{field['id']}" maxlength="{field.get('maxLength', 40)}" placeholder="{html.escape(field.get('placeholder', ''))}">
                      {f'<span style="font-size: 0.6875rem; color: var(--gray-brown-muted);">{html.escape(field["helpText"])}</span>' if field.get('helpText') else ''}
                    </div>
                    """
            personalization_html = f"""
            <div class="pdp-personalization-card">
              <h4>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                Personalization Options
              </h4>
              <p style="font-size: 0.75rem; color: var(--gray-brown-muted);">Laser-engraved with your custom names, initials or inscriptions.</p>
              {fields_html}
            </div>
            """

        # Specifications rows HTML
        specs_rows = ""
        for spec_k, spec_v in p.get('specifications', {}).items():
            specs_rows += f"""
            <tr>
              <th>{html.escape(spec_k)}</th>
              <td>{html.escape(spec_v)}</td>
            </tr>
            """
        specs_rows += f"""
        <tr>
          <th>Laser Technology</th>
          <td>{html.escape(p.get('laserDetails', 'Creality Falcon A1C 10W Diode Laser'))}</td>
        </tr>
        <tr>
          <th>Dimensions</th>
          <td>{html.escape(p.get('dimensions', 'Confirm on WhatsApp'))}</td>
        </tr>
        """

        # Related Products HTML
        related_cards = ""
        rel_slugs = p.get('relatedProductSlugs', [])
        rel_products = [x for x in products if x['slug'] in rel_slugs]
        if not rel_products:
            rel_products = [x for x in products if x['category'] == p['category'] and x['slug'] != p['slug']][:3]
        for rel_p in rel_products[:3]:
            related_cards += render_product_card(rel_p, '../../')

        # Status badge HTML
        status_badge = '<span class="badge badge-available">Available to Order</span>'
        if p.get('isPersonalizable'):
            status_badge += ' <span class="badge badge-custom">Personalizable</span>'

        page_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(p['name'])} — GRAVORA Handcrafted</title>
  <meta name="description" content="{html.escape(p['shortDescription'])}">
  <link rel="canonical" href="https://rahull8767.github.io/Gravora_/products/{p['slug']}/">
  
  <!-- OpenGraph Social Sharing Metadata -->
  <meta property="og:title" content="{html.escape(p['name'])} — GRAVORA">
  <meta property="og:description" content="{html.escape(p['shortDescription'])}">
  <meta property="og:image" content="../../{primary_img}">
  <meta property="og:type" content="product">
  <meta property="og:url" content="https://rahull8767.github.io/Gravora_/products/{p['slug']}/">

  <!-- JSON-LD Product Schema -->
  <script type="application/ld+json">
  {{
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": {json.dumps(p['name'])},
    "image": [
      {json.dumps(f"https://rahull8767.github.io/Gravora_/{primary_img}")}
    ],
    "description": {json.dumps(p['shortDescription'])},
    "sku": {json.dumps(p['id'])},
    "brand": {{
      "@type": "Brand",
      "name": "GRAVORA"
    }},
    "offers": {{
      "@type": "Offer",
      "url": {json.dumps(f"https://rahull8767.github.io/Gravora_/products/{p['slug']}/")},
      "priceCurrency": "INR",
      "price": "{p['price']}",
      "availability": "https://schema.org/InStock",
      "itemCondition": "https://schema.org/NewCondition"
    }}
  }}
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  
  <link rel="stylesheet" href="../../css/styles.css?v=20261202_v14">
  <link rel="stylesheet" href="../../css/responsive.css?v=20261202_v14">
  <script>window.GRAVORA_BASE_PATH = '../../';</script>
  <script src="../../data/products.js?v=20261202_v14"></script>
  <script src="../../js/cart.js?v=20261202_v14"></script>
  <script src="../../js/wishlist.js?v=20261202_v14"></script>
  <script src="../../js/delivery.js?v=20261202_v14"></script>
  <script src="../../js/app.js?v=20261202_v14"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="../../js/supabase-config.js?v=20261202_v14"></script>
  <script src="../../js/catalog-sync.js?v=20261202_v14"></script>
  <script src="../../js/reviews.js?v=20261202_v14"></script>
</head>
<body>
  {get_shared_header('../../')}

  <main class="wrap">
    <!-- Breadcrumbs -->
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="../../index.html">Home</a>
      <span>/</span>
      <a href="../../products/">Catalog</a>
      <span>/</span>
      <a href="../../products/?cat={cat_slug}">{html.escape(p['category'])}</a>
      <span>/</span>
      <span>{html.escape(p['name'])}</span>
    </nav>

    <!-- Product Detail Layout (Left Gallery | Middle Info | Right Buy Box) -->
    <div class="pdp-grid">
      <!-- 1. Left Image Gallery -->
      <div class="pdp-gallery">
        <div class="gallery-thumbs">
          {thumbs_html}
        </div>
        <div class="gallery-main-view" onclick="openPdpImageViewer()">
          <img id="pdpMainImage" class="gallery-main-img" src="../../{primary_img}" alt="{html.escape(p['name'])}">
          <div class="gallery-zoom-hint">🔍 Tap to Expand</div>
        </div>
      </div>

      <!-- 2. Middle Product Information -->
      <div class="pdp-info">
        <div class="pdp-brand-tagline">GRAVORA CRAFTED CREATION</div>
        <h1 class="pdp-title">{html.escape(p['name'])}</h1>
        <div id="pdpTopRatingSnippet"></div>
        
        <div class="pdp-badges-row">
          {status_badge}
          <span class="badge badge-material">{html.escape(p['materialCategory'].upper())}</span>
          <span class="badge" style="background: var(--sand-soft); color: var(--chocolate-dark);">ID: {p['id']}</span>
        </div>

        <div class="pdp-price-box">
          <div class="pdp-price-main">
            <span id="pdpCurrentPrice">₹{p['price']}</span>
            <span class="pdp-price-note">{html.escape(p.get('priceNote', 'Listed Price'))}</span>
          </div>
          <div style="font-size: 0.75rem; color: var(--gray-brown-muted); margin-top: 4px;">
            Inclusive of laser crafting. Delivery charges calculated separately upon WhatsApp order request.
          </div>
        </div>

        <div class="pdp-material-banner">
          <div>🪵</div>
          <div>
            <strong>Material:</strong> {html.escape(p['material'])}
          </div>
        </div>

        <p style="font-size: 0.9375rem; line-height: 1.65; color: var(--charcoal-ink);">
          {html.escape(p['description'])}
        </p>

        <!-- Design Variants Selection -->
        {f'''
        <div class="pdp-section-block">
          <div class="pdp-block-title">
            <span>Select Design / Style:</span>
            <span id="selectedVariantLabel" style="color: var(--bronze-gold); font-weight: normal;">{p['variants'][0]['name']}</span>
          </div>
          <div class="pdp-variant-chips">
            {variants_html}
          </div>
        </div>
        ''' if variants_html else ''}

        <!-- Personalization Fields -->
        {personalization_html}

        <!-- Specifications Table -->
        <div class="pdp-section-block">
          <div class="pdp-block-title">Product Specifications</div>
          <table class="pdp-specs-table">
            <tbody>
              {specs_rows}
            </tbody>
          </table>
        </div>

        <!-- Craft Transparency Note -->
        <div class="pdp-section-block" style="background: var(--sand-soft); border-radius: var(--radius-md); padding: 14px; border: 1px solid var(--border-light);">
          <strong style="font-size: 0.8125rem; color: var(--chocolate-dark); display: block; margin-bottom: 4px;">
            ⚙️ Workshop & Laser Feasibility Note
          </strong>
          <span style="font-size: 0.75rem; color: var(--gray-brown-muted); line-height: 1.5; display: block;">
            Personalized and assembled on our in-house Creality Falcon A1C (10W blue diode laser) with a working envelope of ~150 × 150 mm. Ready-to-order stock items dispatch in 1–2 days; personalized pieces usually take 2–4 working days.
          </span>
        </div>
      </div>

      <!-- 3. Right Sticky Order Box (Amazon-Inspired Buy Box) -->
      <aside class="pdp-order-box">
        <div class="order-box-price" id="buyBoxPrice">₹{p['price']}</div>
        
        <div class="order-box-status">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>{html.escape(p.get('statusNote', 'Available upon order request'))}</span>
        </div>

        <!-- Quantity Stepper -->
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--charcoal-ink); margin-bottom: 6px;">Quantity:</label>
          <div class="quantity-control">
            <button type="button" class="qty-btn" onclick="stepPdpQuantity(-1)" aria-label="Decrease quantity">-</button>
            <input type="number" class="qty-input" id="pdpQtyInput" value="1" min="1" max="50" step="1" oninput="onPdpQtyChange(this.value)" onchange="onPdpQtyChange(this.value)">
            <button type="button" class="qty-btn" onclick="stepPdpQuantity(1)" aria-label="Increase quantity">+</button>
          </div>
        </div>

        <!-- PIN Code Delivery Checker -->
        <div class="pin-checker-box">
          <label for="pdpPinInput">Check Delivery & Timelines:</label>
          <div class="pin-input-group">
            <input class="pin-input" id="pdpPinInput" type="text" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit PIN">
            <button class="btn btn-secondary btn-sm" id="pdpPinBtn" type="button">Check</button>
          </div>
          <div id="pdpPinResult" class="pin-result-msg"></div>
        </div>

        <!-- Order Action Buttons -->
        <button class="btn btn-whatsapp btn-block btn-lg" type="button" onclick="submitPdpWhatsAppOrder()">
          Order Now on WhatsApp ↗
        </button>

        <button class="btn btn-primary btn-block" type="button" onclick="addPdpToCart()">
          Add to Cart
        </button>

        <button class="btn btn-ghost btn-block btn-sm" type="button" onclick="GravoraApp.openGeneralEnquiry('Hello Gravora! I have a question about {html.escape(p['name'])} (ID: {p['id']}).');">
          Ask a Question on WhatsApp 💬
        </button>

        <button class="btn btn-ghost btn-block btn-sm" type="button" onclick="GravoraApp.shareProduct('{html.escape(p['name'])}')">
          Share Product 🔗
        </button>

        <!-- Order Box Trust Badges -->
        <div class="order-box-trust">
          <span>✔ Direct WhatsApp order confirmation</span>
          <span>✔ Safe pan-India padded courier dispatch</span>
          <span>✔ No upfront website credit card payment</span>
        </div>
      </aside>
    </div>

    <!-- CUSTOMER RATINGS & VERIFIED REVIEWS SECTION -->
    <section class="wrap" id="customerReviewsSection">
      <div id="productReviewsContainer"></div>
    </section>

    <!-- Related Products -->
    <section class="section-padding" style="border-top: 1px solid var(--border-light); margin-top: 32px;">
      <div class="section-header">
        <span class="eyebrow">Complementary Creations</span>
        <h2>You May Also Like</h2>
      </div>
      <div class="product-grid" style="grid-template-columns: repeat(3, 1fr);">
        {related_cards}
      </div>
    </section>
  </main>

  <!-- Mobile Sticky Bottom Bar -->
  <div class="mobile-sticky-bar">
    <div class="mobile-sticky-price">
      <span>Total:</span>
      <strong id="mobileStickyPrice">₹{p['price']}</strong>
    </div>
    <div class="mobile-sticky-actions">
      <button class="btn btn-primary btn-sm" onclick="addPdpToCart()">Add to Cart</button>
      <button class="btn btn-whatsapp btn-sm" onclick="submitPdpWhatsAppOrder()">Order Now ↗</button>
    </div>
  </div>

  {get_shared_footer('../../')}
  {get_shared_drawers_and_modals('../../')}

  <script>
    window.GRAVORA_IMAGE_MAP = {json.dumps(load_webp_map(), ensure_ascii=False)};
    let currentProduct = (window.GRAVORA_PRODUCTS && window.GRAVORA_PRODUCTS.find(x => x.id === '{p['id']}')) || {json.dumps(p, ensure_ascii=False)};
    const compiledBasePrice = {p['price']};
    let selectedVariant = (currentProduct.variants && currentProduct.variants.length > 0) ? currentProduct.variants[0] : null;
    let currentQty = 1;

    window.syncPdpFromCatalog = function(products) {{
      if (!Array.isArray(products)) return;
      const updated = products.find(x => x.id === currentProduct.id || x.slug === currentProduct.slug);
      if (!updated) return;

      const prevVariantId = selectedVariant ? selectedVariant.id : null;
      currentProduct = updated;

      if (updated.variants && updated.variants.length > 0) {{
        selectedVariant = updated.variants.find(v => v.id === prevVariantId) || updated.variants[0];
      }} else {{
        selectedVariant = null;
      }}

      const titleEl = document.querySelector('.pdp-title');
      if (titleEl && updated.name) titleEl.textContent = updated.name;

      const priceNoteEl = document.querySelector('.pdp-price-note');
      if (priceNoteEl && updated.priceNote) priceNoteEl.textContent = updated.priceNote;

      const labelEl = document.getElementById('selectedVariantLabel');
      if (labelEl && selectedVariant) labelEl.textContent = selectedVariant.name;

      const chipsContainer = document.querySelector('.pdp-variant-chips');
      if (chipsContainer && updated.variants && updated.variants.length > 0) {{
        chipsContainer.innerHTML = updated.variants.map(v => {{
          const isActive = selectedVariant && v.id === selectedVariant.id ? 'active' : '';
          const vImg = v.image ? (v.image.startsWith('http') || v.image.startsWith('data:') ? v.image : `../../${{v.image}}`) : '';
          const offsetTag = v.priceOffset ? ` (+₹${{v.priceOffset}})` : '';
          return `<button type="button" class="variant-chip ${{isActive}}" data-variant-id="${{v.id}}" data-variant-name="${{v.name}}" data-price-offset="${{v.priceOffset || 0}}" data-img="${{vImg}}" onclick="selectProductVariant(this)">${{v.name}}${{offsetTag}}</button>`;
        }}).join('');
      }}

      updatePdpPrice();
    }};

    document.addEventListener('DOMContentLoaded', () => {{
      // Initialize PIN code checker
      GravoraDelivery.attachPinChecker('pdpPinInput', 'pdpPinBtn', 'pdpPinResult', {str(p.get('status') == 'Made to Order' or p.get('isPersonalizable', False)).lower()});
      updatePdpPrice();

      // Initialize Customer Ratings & Verified Reviews
      if (window.GravoraReviews) {{
        window.GravoraReviews.renderProductReviewsSection('{p['id']}');
      }}
    }});

    function updatePdpMainImage(rawUrl) {{
      const imgEl = document.getElementById('pdpMainImage');
      if (!imgEl) return;

      const cleanKey = rawUrl.replace(/^(\\.\\.\\/)+/, '').replace(/^\\.\\//, '').replace(/^\\//, '');
      const filename = cleanKey.split('/').pop();

      // Check if WebP picture source is present
      const pictureEl = imgEl.closest('picture');
      const sourceEl = pictureEl ? pictureEl.querySelector('source') : null;

      // Check if image map has responsive WebP variants
      const webpData = window.GRAVORA_IMAGE_MAP && (window.GRAVORA_IMAGE_MAP[cleanKey] || window.GRAVORA_IMAGE_MAP[filename]);

      if (webpData && sourceEl) {{
        // Build responsive srcset
        const widths = Object.keys(webpData).filter(k => k !== 'full').sort((a,b) => parseInt(a,10) - parseInt(b,10));
        if (widths.length > 0) {{
          const srcsetParts = widths.map(w => `../../${{webpData[w]}} ${{w}}w`);
          sourceEl.srcset = srcsetParts.join(', ');
          const bestFallback = webpData['768'] || webpData[widths[widths.length - 1]] || webpData['full'];
          imgEl.src = `../../${{bestFallback}}`;
        }} else {{
          sourceEl.srcset = `../../${{webpData['full'] || rawUrl}}`;
          imgEl.src = `../../${{webpData['full'] || rawUrl}}`;
        }}
      }} else {{
        if (sourceEl) {{
          sourceEl.srcset = rawUrl;
        }}
        imgEl.src = rawUrl;
      }}
    }}

    function switchPdpImage(url, thumbEl) {{
      updatePdpMainImage(url);
      document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
      if (thumbEl) thumbEl.classList.add('active');
    }}

    function openPdpImageViewer() {{
      const imgEl = document.getElementById('pdpMainImage');
      const mainSrc = imgEl ? (imgEl.currentSrc || imgEl.src) : '';
      const viewerImg = document.getElementById('imageViewerImg');
      if (viewerImg) viewerImg.src = mainSrc;
      const modal = document.getElementById('imageViewerModal');
      if (modal) modal.classList.add('active');
    }}

    function selectProductVariant(chipEl) {{
      document.querySelectorAll('.variant-chip').forEach(c => c.classList.remove('active'));
      chipEl.classList.add('active');

      const vId = chipEl.dataset.variantId;
      selectedVariant = currentProduct.variants.find(v => v.id === vId);

      const labelEl = document.getElementById('selectedVariantLabel');
      if (labelEl && selectedVariant) labelEl.textContent = selectedVariant.name;

      // Update Main Product Image and corresponding Gallery Thumbnail
      const targetImg = chipEl.dataset.img || (selectedVariant && selectedVariant.image ? `../../${{selectedVariant.image}}` : '');
      if (targetImg && targetImg.trim()) {{
        updatePdpMainImage(targetImg.trim());

        // Highlight matching thumbnail if exists
        const cleanTarget = targetImg.trim().replace(/^(\\.\\.\\/)+/, '');
        document.querySelectorAll('.gallery-thumb').forEach(t => {{
          const tImg = t.querySelector('img');
          const tSrc = (tImg?.getAttribute('src') || '').replace(/^(\\.\\.\\/)+/, '');
          if (tSrc && cleanTarget.includes(tSrc.split('/').pop().replace(/\\.webp|\\.png|\\.jpg/, ''))) {{
            document.querySelectorAll('.gallery-thumb').forEach(x => x.classList.remove('active'));
            t.classList.add('active');
          }}
        }});
      }}

      // Update specs if variant has specific specifications
      if (selectedVariant && selectedVariant.specifications) {{
        for (const [sKey, sVal] of Object.entries(selectedVariant.specifications)) {{
          const rowEl = document.querySelector(`.pdp-specs-table tr[data-spec="${{sKey}}"] td`);
          if (rowEl) rowEl.textContent = sVal;
        }}
      }}

      updatePdpPrice();
    }}

    function stepPdpQuantity(delta) {{
      const inputEl = document.getElementById('pdpQtyInput');
      let val = parseInt(inputEl ? inputEl.value : currentQty, 10);
      if (isNaN(val)) val = 1;
      val = Math.min(50, Math.max(1, Math.floor(val + delta)));
      currentQty = val;
      if (inputEl) inputEl.value = currentQty;
      updatePdpPrice();
    }}

    function onPdpQtyChange(val) {{
      let parsed = parseInt(val, 10);
      if (isNaN(parsed) || parsed < 1) parsed = 1;
      if (parsed > 50) parsed = 50;
      currentQty = parsed;
      const inputEl = document.getElementById('pdpQtyInput');
      if (inputEl) inputEl.value = currentQty;
      updatePdpPrice();
    }}

    function updatePdpPrice() {{
      const offset = selectedVariant ? (selectedVariant.priceOffset || 0) : 0;
      const unit = (currentProduct.price || compiledBasePrice) + offset;
      const total = unit * currentQty;

      const currentPriceEl = document.getElementById('pdpCurrentPrice');
      if (currentPriceEl) currentPriceEl.textContent = `₹${{unit}}`;
      const buyBoxPriceEl = document.getElementById('buyBoxPrice');
      if (buyBoxPriceEl) buyBoxPriceEl.textContent = `₹${{total}}`;
      const mobilePrice = document.getElementById('mobileStickyPrice');
      if (mobilePrice) mobilePrice.textContent = `₹${{total}}`;
    }}

    function getPdpCustomization() {{
      const custom = {{}};
      document.querySelectorAll('.custom-input').forEach(inp => {{
        if (inp.value && inp.value.trim().length > 0) {{
          custom[inp.name] = inp.value.trim();
        }}
      }});
      return custom;
    }}

    function submitPdpWhatsAppOrder() {{
      const custom = getPdpCustomization();
      const pin = document.getElementById('pdpPinInput')?.value || '';
      GravoraApp.orderProductOnWhatsApp(currentProduct, selectedVariant, custom, currentQty, pin);
    }}

    function addPdpToCart() {{
      const custom = getPdpCustomization();
      GravoraCart.addItem(currentProduct, selectedVariant, custom, currentQty);
    }}
  </script>
</body>
</html>
"""
        with open(os.path.join(p_dir, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(page_html)

    print(f'Successfully generated {len(products)} individual product detail pages in products/<slug>/index.html!')

generate_product_pages()

# ==============================================================================
# 4. GENERATE 404.html (Graceful Fallback & SPA Client Router for GitHub Pages)
# ==============================================================================
def generate_404_page():
    html_404 = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page Not Found — GRAVORA</title>
  <link rel="stylesheet" href="css/styles.css?v=20261202_v14">
  <link rel="stylesheet" href="css/responsive.css?v=20261202_v14">
  <script src="data/products.js?v=20261202_v14"></script>
  <script>
    // Intelligent client router: If the user opened a direct slug like /products/laser-cut-mountain-clock
    // redirect to the canonical path
    const path = window.location.pathname;
    const match = path.match(/\\/products\\/([^\\/]+)/);
    if (match && match[1] && window.GRAVORA_PRODUCTS) {{
      const slug = match[1];
      const p = window.GRAVORA_PRODUCTS.find(x => x.slug === slug || x.id.toLowerCase() === slug.toLowerCase());
      if (p) {{
        window.location.replace('/Gravora_/products/' + p.slug + '/');
      }}
    }}

    document.addEventListener('DOMContentLoaded', () => {{
      if (window.GravoraReviews) {{
        window.GravoraReviews.syncProductRatings();
        window.GravoraReviews.renderAllStoreReviewsSection('homeAllReviewsContainer');
      }}
    }});
  </script>
</head>
<body style="min-height: 100vh; display: flex; flex-direction: column;">
  <div style="margin: auto; text-align: center; padding: 60px 20px;">
    <img src="assets/gravora-logo.png" alt="GRAVORA" style="height: 54px; margin: 0 auto 24px;">
    <h1 style="font-size: 2.5rem; margin-bottom: 12px;">Creation Not Found</h1>
    <p style="color: var(--gray-brown-muted); margin-bottom: 24px;">The page or product link you followed may have moved or been renamed.</p>
    <div style="display: flex; gap: 12px; justify-content: center;">
      <a href="index.html" class="btn btn-primary">Return to Homepage</a>
      <a href="products/" class="btn btn-secondary">Explore Catalog</a>
    </div>
  </div>
</body>
</html>
"""
    with open('404.html', 'w', encoding='utf-8') as f:
        f.write(html_404)
    print('Generated 404.html successfully!')

generate_404_page()
