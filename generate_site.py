import json
import os
import re
import html
from build_page_templates import get_shared_header, get_shared_footer, get_shared_drawers_and_modals

SITE_URL = "https://rahull8767.github.io/Gravora_"

def get_favicons_html(bp=''):
    return f"""  <link rel="preconnect" href="https://ahwksfanhoobmhmxrvqq.supabase.co" crossorigin>
  <link rel="icon" type="image/png" sizes="32x32" href="{bp}assets/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="{bp}assets/favicon-16x16.png">
  <link rel="apple-touch-icon" sizes="180x180" href="{bp}assets/apple-touch-icon.png">
  <link rel="manifest" href="{bp}site.webmanifest">"""

def resolve_asset_url(raw_url, bp=''):
    if not raw_url:
        return f"{bp}assets/hero-multi-material.jpg"
    s = str(raw_url).strip()
    if s.startswith('http://') or s.startswith('https://') or s.startswith('data:'):
        return s
    clean = s.lstrip('/')
    while clean.startswith('../') or clean.startswith('./'):
        clean = clean[3:] if clean.startswith('../') else clean[2:]
    return f"{bp}{clean}"

def load_webp_map():
    supa_map = os.path.join(os.path.dirname(__file__), 'data', 'image-map.json')
    if os.path.exists(supa_map):
        with open(supa_map, 'r', encoding='utf-8') as f:
            return json.load(f)
    map_path = os.path.join(os.path.dirname(__file__), 'data', 'image-webp-map.json')
    if os.path.exists(map_path):
        with open(map_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {}

with open('data/products.json', 'r', encoding='utf-8') as f:
    db = json.load(f)

products = [p for p in db['products'] if p.get('publishStatus') != 'draft' and p.get('status') != 'draft']
categories = db['categories']
materials = db['materials']

# Canonical mapping of category name to category filter slug
cat_name_to_id = {c['name']: c['id'] for c in categories}
cat_name_to_id['Personalized Gifts'] = 'personalized-gifts'

def get_starting_price(p):
    ac = p.get('assemblyConfig') or {}
    base_price = float(p.get('price') or 0)
    if ac.get('enabled'):
        if ac.get('enableDiy') and ac.get('diyPrice'):
            base_price = float(ac['diyPrice'])
        elif ac.get('enableAssembled') and ac.get('pricingMode') == 'independent' and ac.get('assembledPrice'):
            base_price = float(ac['assembledPrice'])
    variant_prices = [base_price + float(v.get('priceOffset') or 0) for v in p.get('variants', [])]
    valid_prices = [price for price in variant_prices if price > 0]
    return min(valid_prices) if valid_prices else base_price

def get_price_label(p):
    price = get_starting_price(p)
    return f"From ₹{price:,.0f}" if price > 0 else 'Price on request'

def is_product_configurable(p):
    ac = p.get('assemblyConfig') or {}
    if ac.get('enabled'):
        return True
    if len(p.get('variants') or []) > 1:
        return True
    if len(p.get('optionGroups') or []) > 0:
        return True
    if any(f.get('required') for f in (p.get('personalizationFields') or [])):
        return True
    return False

def render_product_card(p, base_path=''):
    primary_img = p['images'][0]['url'] if p['images'] else 'assets/hero-multi-material.jpg'
    review_href = f"{base_path}products/{p['slug']}/#customerReviewsSection"
    configurable = is_product_configurable(p)
    btn_label = 'Choose Options' if configurable else 'Add to Cart'

    return f"""
    <article class="product-card" data-id="{p['id']}" data-category="{p['category']}" data-family="{p.get('familyId', '')}" data-material="{p['materialCategory']}" data-price="{get_starting_price(p):.0f}" data-personalizable="{str(p.get('isPersonalizable', False)).lower()}" data-concept="false">
      <div class="card-media">
        <a href="{base_path}products/{p['slug']}/" aria-label="{html.escape(p['name'])}">
          <img src="{base_path}{primary_img}" alt="{html.escape(p['name'])}" loading="lazy">
        </a>
        <button class="wishlist-toggle" data-slug="{p['slug']}" onclick="GravoraWishlist.toggle('{p['slug']}')" aria-label="Save to wishlist">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="card-body">
        <h3 class="card-title">
          <a href="{base_path}products/{p['slug']}/">{html.escape(p['name'])}</a>
        </h3>
        <a href="{review_href}" class="card-rating" data-product-id="{p['id']}" style="display: none;"></a>
        <div class="card-price-row">
          <span class="card-price">{get_price_label(p)}</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-primary btn-sm btn-add-cart" onclick="GravoraCart.addFromCard(window.GRAVORA_PRODUCTS.find(x => x.id === '{p['id']}'))">
            {btn_label}
          </button>
        </div>
      </div>
    </article>
    """

# ==============================================================================
# 1. GENERATE HOMEPAGE (index.html)
# ==============================================================================
def generate_homepage():
    featured_products = [p for p in products if p.get('featured')]
    if len(featured_products) < 8:
        featured_ids = {p['id'] for p in featured_products}
        featured_products.extend([p for p in products if p['id'] not in featured_ids])
    featured_products = featured_products[:8]
    featured_cards = "".join([render_product_card(p, '') for p in featured_products])
    
    # Each category uses an existing Gravora product photograph, framed as an
    # illustration so collection imagery is not presented as stock inventory.
    category_image_slugs = {
        'personalized-gifts': 'personalized-gifts',
        'keychains-tags': 'keychains-tags',
        'photo-frames': 'photo-frames',
        'little-worlds-3d-art': 'little-worlds',
        '3d-models-diy-kits': '3d-models-diy-kits',
        'home-decor': 'home-decor',
        'desk-essentials': 'desk-essentials',
        'coasters': 'coasters',
        'leather-accessories': 'leather-accessories',
        'business-corporate-gifts': 'business-corporate-gifts'
    }
    cat_cards_html = ""
    for c in categories[1:]:
        image_slug = category_image_slugs[c['id']]
        image_path = f"assets/categories/{image_slug}"
        cat_cards_html += f"""
        <a class="category-card" href="products/?cat={c['id']}" aria-label="Shop {html.escape(c['name'])} collection">
          <picture class="category-photo-frame">
            <source type="image/webp" srcset="{image_path}-320.webp 320w, {image_path}-480.webp 480w, {image_path}-640.webp 640w" sizes="(max-width: 520px) 46vw, (max-width: 768px) 30vw, (max-width: 1024px) 22vw, 18vw">
            <img class="category-photo" src="{image_path}-480.webp" srcset="{image_path}-320.webp 320w, {image_path}-480.webp 480w, {image_path}-640.webp 640w" sizes="(max-width: 520px) 46vw, (max-width: 768px) 30vw, (max-width: 1024px) 22vw, 18vw" width="480" height="480" alt="Illustrative category image: {html.escape(c['name'])}; available designs vary" loading="lazy" decoding="async">
          </picture>
          <div class="category-name">{html.escape(c['name'])}</div>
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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>GRAVORA — Crafted to Leave a Mark | Handcrafted Personalised Gifts &amp; Laser Crafts</title>
  <meta name="description" content="Discover handcrafted personalised gifts, custom engravings, 3D laser-cut models, desk accessories, and decor in wood, leather, slate, acrylic and cork. Pan-India WhatsApp ordering.">
  <link rel="canonical" href="{SITE_URL}/">
  <meta property="og:title" content="GRAVORA — Crafted to Leave a Mark">
  <meta property="og:description" content="Discover handcrafted personalised gifts, custom engravings, 3D wooden models, and desk accessories. Order directly on WhatsApp.">
  <meta property="og:image" content="{SITE_URL}/assets/hero-multi-material.jpg">
  <meta property="og:url" content="{SITE_URL}/">
  <meta property="og:site_name" content="GRAVORA">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_image">
{get_favicons_html('')}
  <script type="application/ld+json">
  {{
    "@context": "https://schema.org",
    "@graph": [
      {{
        "@type": "Organization",
        "name": "GRAVORA",
        "url": "{SITE_URL}/",
        "logo": "{SITE_URL}/assets/gravora-logo.webp",
        "email": "gravora01@gmail.com",
        "sameAs": ["https://instagram.com/gravora.co"]
      }},
      {{
        "@type": "WebSite",
        "name": "GRAVORA",
        "url": "{SITE_URL}/",
        "potentialAction": {{
          "@type": "SearchAction",
          "target": "{SITE_URL}/products/?q={{search_term_string}}",
          "query-input": "required name=search_term_string"
        }}
      }}
    ]
  }}
  </script>

  <!-- Google Fonts: Plus Jakarta Sans & Cormorant Garamond -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  
  <link rel="stylesheet" href="css/styles.css?v=20261205_v27">
  <link rel="stylesheet" href="css/responsive.css?v=20261205_v27">
  <script>window.GRAVORA_BASE_PATH = '';</script>
  <script src="data/products.js?v=20261205_v27"></script>
  <script src="js/images.js?v=20261205_v27"></script>
  <script src="js/cart.js?v=20261205_v27"></script>
  <script src="js/wishlist.js?v=20261205_v27"></script>
  <script src="js/delivery.js?v=20261205_v27"></script>
  <script src="js/app.js?v=20261205_v27"></script>
  <script src="js/configurator.js?v=20261205_v27"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="js/supabase-config.js?v=20261205_v27"></script>
  <script src="js/catalog-sync.js?v=20261205_v27"></script>
  <script src="js/reviews.js?v=20261205_v27"></script>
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
            <a class="btn btn-secondary btn-lg" href="products/">Explore Collections</a>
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
            <strong>Handcrafted in Nagpur</strong>
            <span>Made-to-order laser cutting, hand finishing &amp; transparent pricing.</span>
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
          <p>Find the perfect handcrafted piece tailored for your home, desk, or cherished memories. <span class="category-visual-note">Images illustrate collection styles; available designs vary.</span></p>
        </div>
        <div class="categories-grid">
          {cat_cards_html}
        </div>
      </div>
    </section>

    <!-- FEATURED PRODUCTS & GIFT COLLECTIONS -->
    <section class="section-padding" id="shop" style="scroll-margin-top: 84px;">
      <div class="wrap">
        <div class="section-header">
          <span class="eyebrow">Curated Creations</span>
          <h2>Featured Products</h2>
        </div>

        <!-- Gift Filter Chips -->
        <div class="gift-tabs">
          <button class="gift-tab active" onclick="filterHomeProducts('all', this)">All</button>
          <button class="gift-tab" onclick="filterHomeProducts('under-299', this)">Under ₹299</button>
          <button class="gift-tab" onclick="filterHomeProducts('under-499', this)">Under ₹499</button>
          <button class="gift-tab" onclick="filterHomeProducts('personalized', this)">Personalised</button>
          <button class="gift-tab" onclick="filterHomeProducts('home-desk', this)">Home &amp; Desk</button>
          <button class="gift-tab" onclick="filterHomeProducts('premium', this)">Premium</button>
        </div>

        <div class="product-grid" id="homeProductGrid">
          {featured_cards}
        </div>
        <div id="homeFilterEmptyState" style="display: none; text-align: center; padding: 28px; color: var(--gray-brown-muted);">
          No featured products match this filter. <a href="products/" style="color: var(--bronze-gold); font-weight: 600;">Browse full catalog →</a>
        </div>

        <div style="text-align: center; margin-top: 36px;">
          <a href="products/" class="btn btn-secondary btn-lg">View All Products →</a>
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
              <div class="material-title">Slate</div>
              <div class="material-subtitle">Laser-Etched Coasters</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/gravora-cork-coaster-bookmark-set.png" alt="Cork material">
            <div class="material-info">
              <div class="material-title">Renewable Cork</div>
              <div class="material-subtitle">Coasters &amp; Bookmarks</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/gravora-thank-you-display-stand.png" alt="Black / Opaque Acrylic material">
            <div class="material-info">
              <div class="material-title">Black / Opaque Acrylic</div>
              <div class="material-subtitle">Surface Engraved Signs</div>
            </div>
          </div>
          <div class="material-card">
            <img class="material-img" src="assets/engraved-gravora-black-metal-card.png" alt="Anodised Aluminium / Coated Metal">
            <div class="material-info">
              <div class="material-title">Anodised Aluminium</div>
              <div class="material-subtitle">Coated Metal Marking</div>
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
            <a class="btn btn-whatsapp" href="https://wa.me/917447444973?text=Hi%20GRAVORA!%20I'd%20like%20a%20bulk%20quote." target="_blank" rel="noopener" onclick="GravoraApp.openWhatsApp('bulk'); return false;">
              Request a Bulk Quote on WhatsApp ↗
            </a>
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

        <!-- Packaging with a Second Life -->
        <div style="margin-top: 40px; padding: 24px; background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: var(--radius-lg);">
          <span class="eyebrow" style="color: var(--bronze-gold); font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em;">Sustainable Craft</span>
          <h3 style="margin: 6px 0 8px;">Packaging with a Second Life</h3>
          <p style="color: var(--gray-brown-muted); font-size: 0.9375rem; max-width: 72ch;">
            We design our protective gift boxes and kraft sleeves to be reused for keepsake storage rather than thrown away.
          </p>
        </div>

        <!-- Trust Badges Grid -->
        <div class="trust-features-grid">
          <div class="trust-item">
            <div class="trust-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="4"></circle><line x1="12" y1="2" x2="12" y2="5"></line><line x1="12" y1="19" x2="12" y2="22"></line><line x1="2" y1="12" x2="5" y2="12"></line><line x1="19" y1="12" x2="22" y2="12"></line></svg>
            </div>
            <div class="trust-title">Precision Laser Craft</div>
            <div class="trust-desc">Clean vector cutting and photo engraving on select timber and multi-material blanks.</div>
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
    <!-- FREQUENTLY ASKED QUESTIONS -->
    <section class="section-padding section-white" id="faq">
      <div class="wrap" style="max-width: 880px;">
        <div class="section-header">
          <span class="eyebrow">Helpful Answers</span>
          <h2>Frequently Asked Questions</h2>
        </div>
        <div class="pdp-accordions">
          <details class="pdp-accordion-item" open>
            <summary>How long does delivery take?</summary>
            <div class="pdp-accordion-body">Stock designs dispatch in 1–2 working days and personalised made-to-order pieces dispatch in 2–4 working days from Nagpur. Courier delivery typically takes 1–2 days locally and 4–7 working days pan-India.</div>
          </details>
          <details class="pdp-accordion-item">
            <summary>Do I get a preview before engraving?</summary>
            <div class="pdp-accordion-body">Yes! For personalised portraits, names, and custom layouts, we share a preview on WhatsApp for your approval before we start laser engraving.</div>
          </details>
          <details class="pdp-accordion-item">
            <summary>What photo quality works best for portraits?</summary>
            <div class="pdp-accordion-body">High-resolution, well-lit, front-facing photos give the sharpest engraving. See our <a href="custom-orders/" style="color: var(--bronze-gold); font-weight: 600;">Custom Orders &amp; Photo Guide</a>.</div>
          </details>
          <details class="pdp-accordion-item">
            <summary>What is your return &amp; bulk order policy?</summary>
            <div class="pdp-accordion-body">Personalised pieces are non-returnable unless damaged in transit (report within 24 hours with an unboxing video/photo). For corporate or bulk gifting, message us on WhatsApp for custom pricing.</div>
          </details>
        </div>
        <script type="application/ld+json">
        {{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            {{"@type":"Question","name":"How long does delivery take?","acceptedAnswer":{{"@type":"Answer","text":"Stock designs dispatch in 1-2 working days and personalised made-to-order pieces in 2-4 working days from Nagpur, with 1-7 working days courier transit."}}}},
            {{"@type":"Question","name":"Do I get a preview before engraving?","acceptedAnswer":{{"@type":"Answer","text":"Yes, we share a digital layout preview on WhatsApp for approval before laser production."}}}},
            {{"@type":"Question","name":"What photo quality works best for portraits?","acceptedAnswer":{{"@type":"Answer","text":"High-resolution, well-lit, front-facing photos give the cleanest laser engraving."}}}},
            {{"@type":"Question","name":"What is your return policy?","acceptedAnswer":{{"@type":"Answer","text":"Personalised items are non-returnable unless damaged in transit; report within 24 hours with an unboxing photo or video."}}}}
          ]
        }}
        </script>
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

      let visibleCount = 0;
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
        if (match) visibleCount++;
      }});
      const emptyEl = document.getElementById('homeFilterEmptyState');
      if (emptyEl) emptyEl.style.display = visibleCount === 0 ? 'block' : 'none';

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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>All Handcrafted Products & Personalized Gifts — GRAVORA</title>
  <meta name="description" content="Explore Gravora's full catalog of personalized gifts, 3D laser-cut wooden models, executive desk nameplates, drink coasters and decor.">
  <link rel="canonical" href="https://rahull8767.github.io/Gravora_/products/">
  
  <link rel="preconnect" href="https://ahwksfanhoobmhmxrvqq.supabase.co" crossorigin>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  
  <link rel="stylesheet" href="../css/styles.css?v=20261205_v27">
  <link rel="stylesheet" href="../css/responsive.css?v=20261205_v27">
  <script>window.GRAVORA_BASE_PATH = '../';</script>
  <script src="../data/products.js?v=20261205_v27"></script>
  <script src="../js/images.js?v=20261205_v27"></script>
  <script src="../js/cart.js?v=20261205_v27"></script>
  <script src="../js/wishlist.js?v=20261205_v27"></script>
  <script src="../js/delivery.js?v=20261205_v27"></script>
  <script src="../js/app.js?v=20261205_v27"></script>
  <script src="../js/configurator.js?v=20261205_v27"></script>
  <script src="../js/product-schema.js?v=20261205_v27"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="../js/supabase-config.js?v=20261205_v27"></script>
  <script src="../js/catalog-sync.js?v=20261205_v27"></script>
  <script src="../js/reviews.js?v=20261205_v27"></script>
  <script src="../js/cloud-pdp.js?v=20261205_v27"></script>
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
        <!-- Photographic Subcategory / Product Family Filter Bar -->
        <div class="family-filter-bar" id="familyFilterBar" style="display: none;">
          <button type="button" class="family-filter-chip active" data-family="all" onclick="selectCatalogFamily('all', this)">
            <img src="../assets/wooden-vintage-roadster.png" alt="All Models">
            <span>All Models</span>
          </button>
          <button type="button" class="family-filter-chip" data-family="vehicles" onclick="selectCatalogFamily('vehicles', this)">
            <img src="../assets/wooden-vintage-roadster.png" alt="Vehicles">
            <span>Vehicles</span>
          </button>
          <button type="button" class="family-filter-chip" data-family="animals" onclick="selectCatalogFamily('animals', this)">
            <img src="../assets/wooden-majestic-stag.png" alt="Animals">
            <span>Animals</span>
          </button>
          <button type="button" class="family-filter-chip" data-family="dinosaurs" onclick="selectCatalogFamily('dinosaurs', this)">
            <img src="../assets/wooden-dinosaur-skeleton.png" alt="Dinosaurs">
            <span>Dinosaurs</span>
          </button>
          <button type="button" class="family-filter-chip" data-family="architecture" onclick="selectCatalogFamily('architecture', this)">
            <img src="../assets/intricate-wooden-mandir-om-detail.png" alt="Architecture">
            <span>Architecture</span>
          </button>
        </div>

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
      const famParam = params.get('family');
      const qParam = params.get('q');

      if (catParam) {{
        const cb = Array.from(document.querySelectorAll('input[name="category"]')).find(el => el.value === catParam);
        if (cb) cb.checked = true;
      }}
      if (famParam) {{
        window.activeFamilyFilter = famParam;
        const fBtn = Array.from(document.querySelectorAll('.family-filter-chip')).find(el => el.dataset.family === famParam);
        if (fBtn) {{
          document.querySelectorAll('.family-filter-chip').forEach(b => b.classList.remove('active'));
          fBtn.classList.add('active');
        }}
      }}
      if (matParam) {{
        const cb = Array.from(document.querySelectorAll('input[name="material"]')).find(el => el.value === matParam);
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

    window.activeFamilyFilter = 'all';

    window.selectCatalogFamily = function(familyId, btnEl) {{
      window.activeFamilyFilter = familyId || 'all';
      document.querySelectorAll('.family-filter-chip').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      applyCatalogFilters(false);
    }};

    function applyCatalogFilters(autoScroll) {{
      const params = new URLSearchParams(window.location.search);
      const query = (params.get('q') || '').toLowerCase().trim();

      const selectedCats = Array.from(document.querySelectorAll('input[name="category"]:checked')).map(cb => cb.value);
      const selectedMats = Array.from(document.querySelectorAll('input[name="material"]:checked')).map(cb => cb.value);
      const priceFilter = document.querySelector('input[name="price"]:checked')?.value || 'all';
      const customOnly = document.querySelector('input[name="customizable"]')?.checked || false;
      const readyOnly = document.querySelector('input[name="ready"]')?.checked || false;

      const familyBar = document.getElementById('familyFilterBar');
      if (familyBar) {{
        const showFamilyBar = selectedCats.includes('3d-models-diy-kits') || (window.activeFamilyFilter && window.activeFamilyFilter !== 'all');
        familyBar.style.display = showFamilyBar ? 'flex' : 'none';
      }}

      const allP = window.GRAVORA_PRODUCTS || [];
      const cards = document.querySelectorAll('#catalogProductGrid .product-card');
      let visibleCount = 0;

      cards.forEach(card => {{
        const id = card.dataset.id;
        const p = allP.find(x => x.id === id);
        if (!p) return;

        let match = true;

        // Product Family Subcategory Filter
        if (window.activeFamilyFilter && window.activeFamilyFilter !== 'all') {{
          if ((p.familyId || '') !== window.activeFamilyFilter) {{
            match = false;
          }}
        }}

        // Search Query
        if (query.length > 0) {{
          const inName = (p.name || '').toLowerCase().includes(query);
          const inCat = (p.category || '').toLowerCase().includes(query);
          const inMat = (p.material || '').toLowerCase().includes(query);
          const inDesc = (p.description || '').toLowerCase().includes(query);
          const inTags = Array.isArray(p.tags) && p.tags.some(t => String(t).toLowerCase().includes(query));
          if (!inName && !inCat && !inMat && !inDesc && !inTags) {{
            match = false;
          }}
        }}

        // Categories
        if (match && selectedCats.length > 0) {{
          const pCatSlugs = (Array.isArray(p.categories) ? p.categories : []).map(c => String(c).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
          const pPrimarySlug = (p.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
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
        cat_slug = cat_name_to_id.get(p['category'], re.sub(r'[^a-z0-9]+', '-', p['category'].lower()).strip('-'))
        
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
                clean_v_name = re.sub(r'\s*\(\s*\+?\s*₹\s*\d+\s*\)\s*$', '', v['name']).strip()
                v_offset = int(v.get('priceOffset', 0) or 0)
                offset_label = f" (+₹{v_offset})" if v_offset > 0 else ""
                variants_html += f"""
                <button type="button" class="variant-chip {v_active}" data-variant-id="{v['id']}" data-variant-name="{html.escape(clean_v_name)}" data-offset="{v_offset}" data-img="{v_img}" onclick="selectProductVariant(this)">
                  {html.escape(clean_v_name)}{offset_label}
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
                    req_attr = "required" if field.get('required') else ""
                    req_mark = " *" if field.get('required') else ""
                    fields_html += f"""
                    <div class="personalization-input-group">
                      <label for="custom_{field['id']}">{html.escape(field['label'])}{req_mark}</label>
                      <input type="text" class="personalization-input custom-input" id="custom_{field['id']}" name="{field['id']}" maxlength="{field.get('maxLength', 40)}" placeholder="{html.escape(field.get('placeholder', ''))}" {req_attr} oninput="refreshPdpCreationSummary()">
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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>{html.escape(p['name'])} — GRAVORA Handcrafted</title>
  <meta name="description" content="{html.escape(p['shortDescription'])}">
  <link rel="canonical" href="{SITE_URL}/products/{p['slug']}/">
{get_favicons_html('../../')}
  
  <!-- OpenGraph Social Sharing Metadata -->
  <meta property="og:title" content="{html.escape(p['name'])} — GRAVORA">
  <meta property="og:description" content="{html.escape(p['shortDescription'])}">
  <meta property="og:image" content="{SITE_URL}/{primary_img}">
  <meta property="og:site_name" content="GRAVORA">
  <meta property="og:type" content="product">
  <meta property="og:url" content="{SITE_URL}/products/{p['slug']}/">
  <meta name="twitter:card" content="summary_large_image">

  <!-- JSON-LD Product & Breadcrumb Schema -->
  <script type="application/ld+json">
  {{
    "@context": "https://schema.org/",
    "@graph": [
      {{
        "@type": "Product",
        "name": {json.dumps(p['name'])},
        "image": [{json.dumps(f"{SITE_URL}/{primary_img}")}],
        "description": {json.dumps(p['shortDescription'])},
        "sku": {json.dumps(p['id'])},
        "brand": {{ "@type": "Brand", "name": "GRAVORA" }},
        "offers": {{
          "@type": "Offer",
          "url": {json.dumps(f"{SITE_URL}/products/{p['slug']}/")},
          "priceCurrency": "INR",
          "price": "{get_starting_price(p):.0f}",
          "availability": "https://schema.org/MadeToOrder",
          "itemCondition": "https://schema.org/NewCondition"
        }}
      }},
      {{
        "@type": "BreadcrumbList",
        "itemListElement": [
          {{ "@type": "ListItem", "position": 1, "name": "Home", "item": "{SITE_URL}/" }},
          {{ "@type": "ListItem", "position": 2, "name": "Catalog", "item": "{SITE_URL}/products/" }},
          {{ "@type": "ListItem", "position": 3, "name": {json.dumps(p['name'])}, "item": "{SITE_URL}/products/{p['slug']}/" }}
        ]
      }}
    ]
  }}
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  
  <link rel="stylesheet" href="../../css/styles.css?v=20261205_v27">
  <link rel="stylesheet" href="../../css/responsive.css?v=20261205_v27">
  <script>window.GRAVORA_BASE_PATH = '../../';</script>
  <script src="../../data/products.js?v=20261205_v27"></script>
  <script src="../../js/images.js?v=20261205_v27"></script>
  <script src="../../js/cart.js?v=20261205_v27"></script>
  <script src="../../js/wishlist.js?v=20261205_v27"></script>
  <script src="../../js/delivery.js?v=20261205_v27"></script>
  <script src="../../js/app.js?v=20261205_v27"></script>
  <script src="../../js/configurator.js?v=20261205_v27"></script>
  <script src="../../js/product-schema.js?v=20261205_v27"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="../../js/supabase-config.js?v=20261205_v27"></script>
  <script src="../../js/catalog-sync.js?v=20261205_v27"></script>
  <script src="../../js/reviews.js?v=20261205_v27"></script>
</head>
<body class="has-pdp-sticky-bar">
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

    <!-- Balanced 2-Column Product Detail Layout (Left Gallery | Right Configuration & Purchase) -->
    <div class="pdp-grid">
      <!-- 1. Left Image Gallery -->
      <div class="pdp-gallery-col">
        <div class="pdp-gallery">
          <div class="gallery-thumbs">
            {thumbs_html}
          </div>
          <div class="gallery-main-view" onclick="openPdpImageViewer()">
            <img id="pdpMainImage" class="gallery-main-img" src="../../{primary_img}" alt="{html.escape(p['name'])}">
            <div class="gallery-zoom-hint">🔍 Tap to Expand</div>
          </div>
        </div>
        <p style="font-size: 0.78rem; color: var(--gray-brown-muted); margin-top: 8px; line-height: 1.45;">
          Each piece is handcrafted after you order. Natural wood grain, tone and burn shade vary slightly, so your piece will be unique.
        </p>
      </div>

      <!-- 2. Right Product Configuration & Purchase Column -->
      <div class="pdp-info">
        <h1 class="pdp-title">{html.escape(p['name'])}</h1>
        <div style="font-size: 0.8125rem; font-weight: 600; color: var(--bronze-gold); margin: 4px 0 6px;">
          Made to order · Ready to dispatch in {int(p.get('manufacturingDays') or 2)} working days
        </div>
        <div id="pdpTopRatingSnippet"></div>

        <div class="pdp-price-box" style="margin: 10px 0 14px;">
          <div class="pdp-price-main">
            <span id="pdpCurrentPrice">₹{get_starting_price(p):.0f}</span>
          </div>
          <div style="font-size: 0.75rem; color: var(--gray-brown-muted); margin-top: 2px;">
            Delivery charges calculated separately at checkout based on your PIN code.
          </div>
        </div>

        <p style="font-size: 0.9375rem; line-height: 1.6; color: var(--charcoal-ink); margin-bottom: 16px;">
          {html.escape(p['shortDescription'])}
        </p>

        <!-- Image-Based Model Switcher (Product Family Siblings) -->
        <div class="pdp-section-block" id="pdpFamilyModelsBlock" style="display: none;">
          <div class="pdp-block-title"><span>Choose Model:</span></div>
          <div class="model-selector-grid" id="pdpModelSelectorGrid"></div>
        </div>

        <!-- Design Variants Selection -->
        {f'''
        <div class="pdp-section-block" id="pdpVariantSection">
          <div class="pdp-block-title">
            <span>Choose Design / Style:</span>
            <span id="selectedVariantLabel" style="color: var(--bronze-gold); font-weight: normal;">{html.escape(re.sub(r'\\s*\\(\\s*\\+?\\s*₹\\s*\\d+\\s*\\)\\s*$', '', p['variants'][0]['name']).strip())}</span>
          </div>
          <div class="pdp-variant-chips">
            {variants_html}
          </div>
        </div>
        ''' if variants_html else ''}

        <!-- Assembly Type Selection (DIY vs Fully Assembled) -->
        <div class="pdp-section-block" id="pdpAssemblySection" style="display: none;">
          <div class="pdp-block-title"><span>Choose Assembly Type:</span></div>
          <div class="assembly-cards-grid" id="pdpAssemblyCards"></div>
        </div>

        <!-- Dynamic Option Groups (Finish, Material, Size, Shape, Pack, Accessories) -->
        <div id="pdpOptionGroupsContainer"></div>

        <!-- Personalization Fields -->
        {personalization_html}
        {'''<div style="font-size: 0.78rem; color: var(--walnut-deep); background: var(--sand-soft); padding: 8px 12px; border-radius: var(--radius-sm); margin: -6px 0 12px;">We'll send you a preview on WhatsApp before engraving.</div>
        <div class="pdp-section-block" id="pdpEngravingPreviewBlock" style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <span style="font-size:0.8125rem; font-weight:700; color:var(--walnut-deep);">Live Engraving Preview &amp; Font</span>
            <select id="pdpEngravingFont" onchange="updatePdpEngravingPreview()" style="padding:5px 10px; border:1px solid var(--border-light); border-radius:6px; font-size:0.8125rem; background:#fff;">
              <option value="Cormorant Garamond, serif">Classic Serif</option>
              <option value="Cormorant Garamond, serif; font-style: italic">Italic Script</option>
              <option value="Inter, sans-serif">Clean Sans</option>
              <option value="Noto Sans Devanagari, sans-serif">Devanagari / Hindi</option>
            </select>
          </div>
          <div id="pdpEngravingPreviewText" style="background:#ebd9be; color:#3d2410; border:1px solid #d4b992; border-radius:6px; padding:14px; text-align:center; font-size:1.35rem; min-height:54px; display:flex; align-items:center; justify-content:center; font-family:'Cormorant Garamond', serif;">Your Text Preview</div>
        </div>''' if p.get('isPersonalizable') else ''}

        <!-- Quantity Stepper -->
        <div class="pdp-section-block" style="display: flex; align-items: center; gap: 14px; flex-wrap: wrap;">
          <label style="font-size: 0.8125rem; font-weight: 700; color: var(--charcoal-ink);">Quantity:</label>
          <div class="quantity-control">
            <button type="button" class="qty-btn" onclick="stepPdpQuantity(-1)" aria-label="Decrease quantity">-</button>
            <input type="number" class="qty-input" id="pdpQtyInput" value="1" min="1" max="50" step="1" oninput="onPdpQtyChange(this.value)" onchange="onPdpQtyChange(this.value)">
            <button type="button" class="qty-btn" onclick="stepPdpQuantity(1)" aria-label="Increase quantity">+</button>
          </div>
        </div>

        <!-- PIN Code Delivery Checker -->
        <div class="pin-checker-box" style="margin-top: 12px;">
          <label for="pdpPinInput">Check Delivery &amp; Timelines:</label>
          <div class="pin-input-group">
            <input class="pin-input" id="pdpPinInput" type="text" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit PIN">
            <button class="btn btn-secondary btn-sm" id="pdpPinBtn" type="button">Check</button>
          </div>
          <div id="pdpPinResult" class="pin-result-msg"></div>
        </div>

        <!-- Live "Your Creation" Configuration Summary -->
        <div class="creation-summary-box" id="pdpCreationSummary"></div>

        <!-- Primary Purchase Actions -->
        <div class="pdp-purchase-actions">
          <button class="btn btn-primary btn-lg" type="button" onclick="addPdpToCart()">
            Add to Cart
          </button>
          <button class="btn btn-whatsapp btn-lg" type="button" onclick="buyNowPdp()">
            Buy Now →
          </button>
        </div>

        <div style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap;">
          <a class="btn btn-ghost btn-sm" href="https://wa.me/917447444973?text=Hi%20GRAVORA!%20I'm%20interested%20in%20{html.escape(p['name'])}" target="_blank" rel="noopener" onclick="GravoraApp.openWhatsApp('product', {{ name: currentProduct.name, variant: selectedVariant ? selectedVariant.name : '', url: window.location.href }}); return false;">
            Ask a Question
          </a>
          <button class="btn btn-ghost btn-sm" type="button" onclick="GravoraApp.shareProduct('{html.escape(p['name'])}')">
            Share Product
          </button>
        </div>
      </div>
    </div>

    <!-- DIY / Assembly "How It Works" Section (shown dynamically for eligible models) -->
    <section id="pdpHowItWorksBlock" style="display: none;"></section>

    <!-- Expandable Product Details Accordions -->
    <section class="pdp-accordions" aria-label="Product details and specifications">
      <details class="pdp-accordion-item" open>
        <summary>Product Details</summary>
        <div class="pdp-accordion-body">
          <p style="margin-bottom: 8px;">{html.escape(p['description'])}</p>
          <p style="font-size: 0.75rem; color: var(--gray-brown-muted);">Product ID: {p['id']} · {html.escape(p.get('laserDetails', 'Creality Falcon A1C 10W Diode Laser'))}</p>
        </div>
      </details>

      <details class="pdp-accordion-item">
        <summary>Dimensions &amp; Materials</summary>
        <div class="pdp-accordion-body">
          <table class="pdp-specs-table">
            <tbody>
              <tr><th>Material</th><td>{html.escape(p['material'])}</td></tr>
              {specs_rows}
            </tbody>
          </table>
        </div>
      </details>

      <details class="pdp-accordion-item">
        <summary>What's Included</summary>
        <div class="pdp-accordion-body" id="pdpWhatsIncludedBody">
          <p>Your handcrafted <strong>{html.escape(p['name'])}</strong>, protective padded packaging, and care instructions.</p>
        </div>
      </details>

      <details class="pdp-accordion-item" id="pdpAssemblyAccordion" style="display: none;">
        <summary>Assembly Instructions</summary>
        <div class="pdp-accordion-body" id="pdpAssemblyAccordionBody"></div>
      </details>

      <details class="pdp-accordion-item">
        <summary>Shipping &amp; Delivery</summary>
        <div class="pdp-accordion-body">
          <p><strong>Preparation &amp; Dispatch:</strong> Made to order in {int(p.get('manufacturingDays') or 2)} working days (plus additional workshop time if Fully Assembled or personalised is selected).</p>
          <p style="margin-top: 6px;"><strong>Nagpur Eligible PINs:</strong> Estimated next-day delivery once preparation is complete.</p>
          <p style="margin-top: 6px;"><strong>Outside Nagpur (Pan-India):</strong> Estimated 5–7 working days via padded courier. Exact shipping fee confirmed on WhatsApp.</p>
        </div>
      </details>

      <details class="pdp-accordion-item">
        <summary>Care Instructions</summary>
        <div class="pdp-accordion-body">
          <p>Wipe gently with a soft, dry cloth. Avoid prolonged direct moisture or harsh chemical cleaners to preserve natural wood grain, leather, and laser-engraved detail.</p>
        </div>
      </details>
    </section>

    <!-- CUSTOMER RATINGS & VERIFIED REVIEWS SECTION -->
    <section id="customerReviewsSection">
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
    <!-- FREQUENTLY ASKED QUESTIONS -->
    <section class="section-padding section-white" id="faq">
      <div class="wrap" style="max-width: 880px;">
        <div class="section-header">
          <span class="eyebrow">Helpful Answers</span>
          <h2>Frequently Asked Questions</h2>
        </div>
        <div class="pdp-accordions">
          <details class="pdp-accordion-item" open>
            <summary>How long does delivery take?</summary>
            <div class="pdp-accordion-body">Stock designs dispatch in 1–2 working days and personalised made-to-order pieces dispatch in 2–4 working days from Nagpur. Courier delivery typically takes 1–2 days locally and 4–7 working days pan-India.</div>
          </details>
          <details class="pdp-accordion-item">
            <summary>Do I get a preview before engraving?</summary>
            <div class="pdp-accordion-body">Yes! For personalised portraits, names, and custom layouts, we share a preview on WhatsApp for your approval before we start laser engraving.</div>
          </details>
          <details class="pdp-accordion-item">
            <summary>What photo quality works best for portraits?</summary>
            <div class="pdp-accordion-body">High-resolution, well-lit, front-facing photos give the sharpest engraving. See our <a href="../../custom-orders/" style="color: var(--bronze-gold); font-weight: 600;">Custom Orders &amp; Photo Guide</a>.</div>
          </details>
          <details class="pdp-accordion-item">
            <summary>What is your return &amp; bulk order policy?</summary>
            <div class="pdp-accordion-body">Personalised pieces are non-returnable unless damaged in transit (report within 24 hours with an unboxing video/photo). For corporate or bulk gifting, message us on WhatsApp for custom pricing.</div>
          </details>
        </div>
        <script type="application/ld+json">
        {{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            {{"@type":"Question","name":"How long does delivery take?","acceptedAnswer":{{"@type":"Answer","text":"Stock designs dispatch in 1-2 working days and personalised made-to-order pieces in 2-4 working days from Nagpur, with 1-7 working days courier transit."}}}},
            {{"@type":"Question","name":"Do I get a preview before engraving?","acceptedAnswer":{{"@type":"Answer","text":"Yes, we share a digital layout preview on WhatsApp for approval before laser production."}}}},
            {{"@type":"Question","name":"What photo quality works best for portraits?","acceptedAnswer":{{"@type":"Answer","text":"High-resolution, well-lit, front-facing photos give the cleanest laser engraving."}}}},
            {{"@type":"Question","name":"What is your return policy?","acceptedAnswer":{{"@type":"Answer","text":"Personalised items are non-returnable unless damaged in transit; report within 24 hours with an unboxing photo or video."}}}}
          ]
        }}
        </script>
      </div>
    </section>
  </main>

  <!-- Mobile Sticky Bottom Bar -->
  <div class="mobile-sticky-bar">
    <div class="mobile-sticky-price">
      <span>Total:</span>
      <strong id="mobileStickyPrice">₹{get_starting_price(p):.0f}</strong>
    </div>
    <div class="mobile-sticky-actions">
      <button class="btn btn-primary btn-sm" onclick="addPdpToCart()">Add to Cart</button>
      <button class="btn btn-whatsapp btn-sm" onclick="buyNowPdp()">Buy Now →</button>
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
      if (updated.familyId === undefined && currentProduct.familyId) updated.familyId = currentProduct.familyId;
      if (updated.familyName === undefined && currentProduct.familyName) updated.familyName = currentProduct.familyName;
      if (updated.modelName === undefined && currentProduct.modelName) updated.modelName = currentProduct.modelName;
      if (updated.assemblyConfig === undefined && currentProduct.assemblyConfig) updated.assemblyConfig = currentProduct.assemblyConfig;
      if (updated.optionGroups === undefined && Array.isArray(currentProduct.optionGroups)) updated.optionGroups = currentProduct.optionGroups;
      currentProduct = updated;

      if (updated.variants && updated.variants.length > 0) {{
        selectedVariant = updated.variants.find(v => v.id === prevVariantId) || updated.variants[0];
      }} else {{
        selectedVariant = null;
      }}

      const titleEl = document.querySelector('.pdp-title');
      if (titleEl && updated.name) titleEl.textContent = updated.name;

      const priceNoteEl = document.querySelector('.pdp-price-note');
      if (priceNoteEl) priceNoteEl.textContent = window.GravoraPricing?.getPriceLabel(updated) || 'Price on request';

      const labelEl = document.getElementById('selectedVariantLabel');
      const cleanSelName = selectedVariant && window.GravoraConfigurator ? window.GravoraConfigurator.cleanLabel(selectedVariant.name) : (selectedVariant ? selectedVariant.name : '');
      if (labelEl && selectedVariant) labelEl.textContent = cleanSelName;

      const chipsContainer = document.querySelector('.pdp-variant-chips');
      if (chipsContainer && updated.variants && updated.variants.length > 0) {{
        chipsContainer.innerHTML = updated.variants.map(v => {{
          const isActive = selectedVariant && v.id === selectedVariant.id ? 'active' : '';
          const vImg = v.image ? resolvePdpAsset(v.image) : '';
          const cleanV = window.GravoraConfigurator ? window.GravoraConfigurator.cleanLabel(v.name) : v.name;
          const offsetTag = v.priceOffset ? ` (+₹${{v.priceOffset}})` : '';
          return `<button type="button" class="variant-chip ${{isActive}}" data-variant-id="${{v.id}}" data-variant-name="${{cleanV}}" data-price-offset="${{v.priceOffset || 0}}" data-img="${{vImg}}" onclick="selectProductVariant(this)">${{cleanV}}${{offsetTag}}</button>`;
        }}).join('');
      }}

      if (typeof initPdpV3Configurator === 'function') {{
        initPdpV3Configurator();
      }}
      updatePdpPrice();
    }};

    let selectedAssembly = null;
    let selectedOptions = {{}};

    document.addEventListener('DOMContentLoaded', () => {{
      initPdpV3Configurator();
      // Initialize PIN code checker
      GravoraDelivery.attachPinChecker('pdpPinInput', 'pdpPinBtn', 'pdpPinResult', {str(p.get('status') == 'Made to Order' or p.get('isPersonalizable', False)).lower()});
      updatePdpPrice();

      // Initialize Customer Ratings & Verified Reviews
      if (window.GravoraReviews) {{
        window.GravoraReviews.renderProductReviewsSection('{p['id']}');
      }}
    }});

    function getPdpConfigState() {{
      return {{
        variant: selectedVariant,
        assembly: selectedAssembly,
        options: selectedOptions,
        customization: getPdpCustomization(),
        quantity: currentQty
      }};
    }}

    function resolvePdpAsset(u) {{
      if (!u) return '../../assets/hero-multi-material.jpg';
      if (u.startsWith('http://') || u.startsWith('https://') || u.startsWith('data:')) return u;
      return '../../' + u.replace(/^\/+/, '');
    }}

    function initPdpV3Configurator() {{
      const cfg = window.GravoraConfigurator;
      if (!cfg) return;

      // 1. Product Family Sibling Models
      const famBlock = document.getElementById('pdpFamilyModelsBlock');
      const famGrid = document.getElementById('pdpModelSelectorGrid');
      const siblings = cfg.getFamilySiblings(currentProduct);
      if (famBlock && famGrid && siblings.length > 1) {{
        famBlock.style.display = 'block';
        famGrid.innerHTML = siblings.map(s => {{
          const isCurr = s.id === currentProduct.id;
          const img = resolvePdpAsset(s.images && s.images[0] ? s.images[0].url : '');
          const minP = cfg.getMinPrice(s);
          return `
            <a href="../../products/${{s.slug}}/" class="model-card ${{isCurr ? 'active' : ''}}">
              ` + '<img src="' + img + '" alt="' + (s.modelName || s.name) + '" class="model-card-img" loading="lazy">' + `
              <div class="model-card-meta">
                <span class="model-card-name">${{s.modelName || s.name}}</span>
                <span class="model-card-price">From ₹${{minP}}</span>
              </div>
            </a>
          `;
        }}).join('');
      }}

      // 2. Assembly Type Selection (DIY vs Fully Assembled)
      const ac = currentProduct.assemblyConfig;
      const asmSection = document.getElementById('pdpAssemblySection');
      const asmGrid = document.getElementById('pdpAssemblyCards');
      if (ac && ac.enabled && asmSection && asmGrid) {{
        asmSection.style.display = 'block';
        if (!selectedAssembly) {{
          selectedAssembly = ac.enableDiy !== false ? 'diy' : 'assembled';
        }}
        renderPdpAssemblyCards();
        renderPdpHowItWorks();
      }}

      // 3. Dynamic Option Groups
      renderPdpOptionGroups();
      refreshPdpCreationSummary();
    }}

    function renderPdpAssemblyCards() {{
      const ac = currentProduct.assemblyConfig;
      const asmGrid = document.getElementById('pdpAssemblyCards');
      if (!ac || !ac.enabled || !asmGrid) return;

      const diyPrice = Number(ac.diyPrice) || Number(currentProduct.price) || 0;
      const assembledPrice = ac.pricingMode === 'independent' && Number(ac.assembledPrice) > 0
        ? Number(ac.assembledPrice)
        : diyPrice + (Number(ac.assembledCharge ?? ac.assemblyCharge) || 0);
      const defaultProdImg = currentProduct.images?.[0]?.url || 'assets/hero-multi-material.jpg';
      const hasDistinctDiyImg = Boolean(ac.diyImage && ac.diyImage !== ac.assembledImage && ac.diyImage !== defaultProdImg);
      const diyImg = hasDistinctDiyImg ? resolvePdpAsset(ac.diyImage) : '';
      const asmImg = resolvePdpAsset(ac.assembledImage || defaultProdImg);

      let html = '';
      if (ac.enableDiy !== false) {{
        const diyThumbHtml = hasDistinctDiyImg
          ? '<img src="' + diyImg + '" alt="Build It Yourself DIY Kit" class="assembly-card-thumb" loading="lazy">'
          : '<div class="assembly-card-diy-placeholder" title="Flat-pack DIY wooden kit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg></div>';
        html += `
          <button type="button" class="assembly-card ${{selectedAssembly === 'diy' ? 'active' : ''}}" data-assembly="diy" onclick="selectPdpAssembly('diy')">
            <div class="assembly-card-top">
              ${{diyThumbHtml}}
              <div>
                <div class="assembly-card-title">Build It Yourself</div>
                <div class="assembly-card-price">₹${{diyPrice}}</div>
              </div>
              <span class="assembly-card-check" aria-hidden="true">✓</span>
            </div>
            <p class="assembly-card-desc">Flat-pack laser-cut kit with step-by-step guide.</p>
          </button>
        `;
      }}
      if (ac.enableAssembled !== false) {{
        html += `
          <button type="button" class="assembly-card ${{selectedAssembly === 'assembled' ? 'active' : ''}}" data-assembly="assembled" onclick="selectPdpAssembly('assembled')">
            <div class="assembly-card-top">
              ` + '<img src="' + asmImg + '" alt="Fully Assembled" class="assembly-card-thumb" loading="lazy">' + `
              <div>
                <div class="assembly-card-title">Fully Assembled</div>
                <div class="assembly-card-price">₹${{assembledPrice}}</div>
              </div>
              <span class="assembly-card-check" aria-hidden="true">✓</span>
            </div>
            <p class="assembly-card-desc">Hand-assembled by Gravora, ready to display.</p>
          </button>
        `;
      }}
      asmGrid.innerHTML = html;
    }}

    function selectPdpAssembly(mode) {{
      selectedAssembly = mode;
      renderPdpAssemblyCards();
      renderPdpHowItWorks();
      const ac = currentProduct.assemblyConfig;
      if (ac) {{
        const defaultProdImg = currentProduct.images?.[0]?.url || 'assets/hero-multi-material.jpg';
        const targetImg = mode === 'diy' ? (ac.diyImage || defaultProdImg) : (ac.assembledImage || defaultProdImg);
        if (targetImg) updatePdpMainImage(resolvePdpAsset(targetImg));
      }}
      updatePdpPrice();
    }}

    function renderPdpHowItWorks() {{
      const block = document.getElementById('pdpHowItWorksBlock');
      const acc = document.getElementById('pdpAssemblyAccordion');
      const accBody = document.getElementById('pdpAssemblyAccordionBody');
      const includedBody = document.getElementById('pdpWhatsIncludedBody');
      const ac = currentProduct.assemblyConfig;
      if (!ac || !ac.enabled || !block) return;

      block.style.display = 'block';
      if (selectedAssembly === 'diy') {{
        const piecesTxt = ac.pieces ? `${{ac.pieces}} precision-cut pieces` : 'Precision laser-cut pieces';
        const durTxt = ac.duration || ac.buildTime || '30–45 mins';
        const diffTxt = ac.difficulty || 'Easy–Medium';
        const toolsTxt = ac.glueRequired ? 'Wood glue recommended' : (ac.toolsRequired || 'Snap-fit interlocking slots — no tools required');
        block.innerHTML = `
          <div class="diy-how-it-works">
            <h3 style="font-size: 1.1rem; margin: 0;">DIY Kit Details &amp; Assembly Experience</h3>
            <p style="font-size: 0.85rem; color: var(--gray-brown-muted); margin-top: 6px;">
              <strong>Components:</strong> ${{piecesTxt}} · <strong>Build Time:</strong> ${{durTxt}} · <strong>Difficulty:</strong> ${{diffTxt}} · <strong>Tools:</strong> ${{toolsTxt}}
            </p>
            <div class="diy-steps-grid">
              <div class="diy-step-card"><div class="diy-step-num">Step 1</div><div class="diy-step-title">Unpack numbered sheets</div></div>
              <div class="diy-step-card"><div class="diy-step-num">Step 2</div><div class="diy-step-title">Follow the assembly guide</div></div>
              <div class="diy-step-card"><div class="diy-step-num">Step 3</div><div class="diy-step-title">Slot &amp; interlock pieces</div></div>
              <div class="diy-step-card"><div class="diy-step-num">Step 4</div><div class="diy-step-title">Display your creation</div></div>
            </div>
          </div>
        `;
        if (includedBody) {{
          includedBody.innerHTML = `<p>Flat-pack <strong>${{currentProduct.name}}</strong> laser-cut wooden sheets (${{piecesTxt}}), printed assembly instructions, and care card.</p>`;
        }}
        if (acc && accBody) {{
          acc.style.display = 'block';
          accBody.innerHTML = `
            <p><strong>Components:</strong> ${{piecesTxt}} · <strong>Estimated Time:</strong> ${{durTxt}} · <strong>Difficulty:</strong> ${{diffTxt}}</p>
            <p style="margin-top: 6px;"><strong>Tools / Glue:</strong> ${{toolsTxt}}</p>
            ${{ac.tutorialUrl ? `<p style="margin-top: 6px;"><a href="${{ac.tutorialUrl}}" target="_blank" rel="noopener" style="color: var(--bronze-gold); font-weight: 700;">View Assembly Guide ↗</a></p>` : ''}}
          `;
        }}
      }} else {{
        const prepTxt = ac.extraPrepDays ? `Requires +${{ac.extraPrepDays}} additional working day(s) for workshop assembly &amp; curing.` : 'Hand-assembled in our workshop before dispatch.';
        block.innerHTML = `
          <div class="diy-how-it-works">
            <h3 style="font-size: 1.1rem; margin: 0;">Fully Assembled — Ready to Display</h3>
            <p style="font-size: 0.875rem; color: var(--gray-brown-muted); margin-top: 6px;">
              Handcrafted, assembled, sanded, and inspected by Gravora. Arrives in protective cushioned packaging, ready to gift or display immediately. ${{prepTxt}}
            </p>
          </div>
        `;
        if (includedBody) {{
          includedBody.innerHTML = `<p>Fully assembled &amp; finished <strong>${{currentProduct.name}}</strong>, protective cushioned gift packaging, and care card. ${{prepTxt}}</p>`;
        }}
        if (acc) acc.style.display = 'none';
      }}
    }}

    function renderPdpOptionGroups() {{
      const container = document.getElementById('pdpOptionGroupsContainer');
      if (!container) return;
      const groups = Array.isArray(currentProduct.optionGroups) ? currentProduct.optionGroups : [];
      if (groups.length === 0) {{
        container.innerHTML = '';
        return;
      }}
      const sorted = [...groups].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
      container.innerHTML = sorted.map(g => {{
        const choices = (g.choices || []).filter(c => c.available !== false);
        if (choices.length === 0) return '';
        if (g.required && !selectedOptions[g.id]) selectedOptions[g.id] = choices[0].id;
        return `
          <div class="pdp-section-block" id="pdpOptGroup_${{g.id}}">
            <div class="pdp-block-title"><span>${{g.name}}${{g.required ? ' *' : ''}}</span></div>
            <div class="pdp-variant-chips">
              ${{choices.map(c => {{
                const isAct = selectedOptions[g.id] === c.id;
                const pTag = c.priceOffset > 0 ? ` (+₹${{c.priceOffset}})` : '';
                const swatch = c.swatchColor ? `<span class="swatch-dot" style="background: ${{c.swatchColor}};"></span>` : '';
                return `<button type="button" class="variant-chip swatch-chip ${{isAct ? 'active' : ''}}" onclick="selectPdpOption('${{g.id}}', '${{c.id}}')">${{swatch}}${{c.label}}${{pTag}}</button>`;
              }}).join('')}}
            </div>
          </div>
        `;
      }}).join('');
    }}

    function selectPdpOption(groupId, choiceId) {{
      selectedOptions[groupId] = choiceId;
      renderPdpOptionGroups();
      updatePdpPrice();
    }}

    function refreshPdpCreationSummary() {{
      if (window.GravoraConfigurator) {{
        window.GravoraConfigurator.renderSummaryBox(currentProduct, getPdpConfigState(), 'pdpCreationSummary');
      }}
    }}

    function updatePdpMainImage(rawUrl) {{
      const imgEl = document.getElementById('pdpMainImage');
      if (!imgEl || !rawUrl) return;

      const pictureEl = imgEl.closest('picture');
      const sourceEl = pictureEl ? pictureEl.querySelector('source') : null;

      if (window.GravoraImages && typeof window.GravoraImages.srcset === 'function') {{
        const info = window.GravoraImages.srcset(rawUrl, '(max-width: 991px) 94vw, 560px', '../../');
        if (sourceEl) sourceEl.srcset = info.srcset || info.src;
        imgEl.src = info.full || info.src;
        return;
      }}

      const isAbs = /^(https?:|data:)/i.test(rawUrl);
      if (isAbs) {{
        if (sourceEl) sourceEl.srcset = rawUrl;
        imgEl.src = rawUrl;
        return;
      }}

      const cleanKey = rawUrl.replace(/^(\\.\\.\\/)+/, '').replace(/^\\.\\//, '').replace(/^\\//, '');
      const filename = cleanKey.split('/').pop();
      const webpData = window.GRAVORA_IMAGE_MAP && (window.GRAVORA_IMAGE_MAP[cleanKey] || window.GRAVORA_IMAGE_MAP[filename]);

      if (webpData && sourceEl) {{
        const widths = Object.keys(webpData).filter(k => k !== 'full').sort((a,b) => parseInt(a,10) - parseInt(b,10));
        if (widths.length > 0) {{
          const srcsetParts = widths.map(w => {{
            const u = webpData[w];
            return `${{/^(https?:|data:)/i.test(u) ? u : '../../' + u}} ${{w}}w`;
          }});
          sourceEl.srcset = srcsetParts.join(', ');
          const bestFallback = webpData['768'] || webpData[widths[widths.length - 1]] || webpData['full'];
          imgEl.src = /^(https?:|data:)/i.test(bestFallback) ? bestFallback : `../../${{bestFallback}}`;
        }} else {{
          const fullU = webpData['full'] || rawUrl;
          const pref = /^(https?:|data:)/i.test(fullU) ? fullU : `../../${{fullU}}`;
          sourceEl.srcset = pref;
          imgEl.src = pref;
        }}
      }} else {{
        const pref = `../../${{cleanKey}}`;
        if (sourceEl) sourceEl.srcset = pref;
        imgEl.src = pref;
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
      let unit = (currentProduct.price || compiledBasePrice) + (selectedVariant ? (selectedVariant.priceOffset || 0) : 0);
      let total = unit * currentQty;
      if (window.GravoraConfigurator) {{
        const pricing = window.GravoraConfigurator.calculatePricing(currentProduct, getPdpConfigState());
        unit = pricing.unitPrice;
        total = pricing.totalPrice;
      }}

      const currentPriceEl = document.getElementById('pdpCurrentPrice');
      if (currentPriceEl) currentPriceEl.textContent = `₹${{unit}}`;
      const buyBoxPriceEl = document.getElementById('buyBoxPrice');
      if (buyBoxPriceEl) buyBoxPriceEl.textContent = `₹${{total}}`;
      const mobilePrice = document.getElementById('mobileStickyPrice');
      if (mobilePrice) mobilePrice.textContent = `₹${{total}}`;
      refreshPdpCreationSummary();
    }}

    function getPdpCustomization() {{
      const custom = {{}};
      document.querySelectorAll('.custom-input').forEach(inp => {{
        if (inp.value && inp.value.trim().length > 0) {{
          custom[inp.name] = inp.value.trim();
        }}
      }});
      const fontSel = document.getElementById('pdpEngravingFont');
      if (fontSel && Object.keys(custom).length > 0) {{
        custom['Engraving Font'] = fontSel.options[fontSel.selectedIndex]?.text || 'Classic Serif';
      }}
      return custom;
    }}

    function updatePdpEngravingPreview() {{
      const box = document.getElementById('pdpEngravingPreviewText');
      const fontSel = document.getElementById('pdpEngravingFont');
      if (!box) return;
      const vals = Array.from(document.querySelectorAll('.custom-input')).map(i => i.value.trim()).filter(Boolean);
      box.textContent = vals.length ? vals.join(' · ') : 'Your Text Preview';
      if (fontSel) {{
        const v = fontSel.value;
        box.style.fontFamily = v.split(';')[0];
        box.style.fontStyle = v.includes('italic') ? 'italic' : 'normal';
      }}
    }}
    document.addEventListener('input', (e) => {{
      if (e.target && e.target.classList && e.target.classList.contains('custom-input')) {{
        updatePdpEngravingPreview();
      }}
    }});

    function validatePdpPersonalization() {{
      document.querySelectorAll('.pdp-field-error').forEach(el => el.remove());
      const requiredInputs = document.querySelectorAll('.custom-input[required]');
      for (const inp of requiredInputs) {{
        if (!inp.value || !inp.value.trim()) {{
          inp.style.borderColor = '#dc2626';
          const labelEl = inp.closest('.custom-field')?.querySelector('label');
          const labelText = labelEl ? labelEl.textContent.replace('*', '').trim() : 'required personalisation';
          const err = document.createElement('div');
          err.className = 'pdp-field-error';
          err.setAttribute('role', 'alert');
          err.style.cssText = 'color:#dc2626;font-size:0.8125rem;font-weight:600;margin-top:4px;';
          err.textContent = `Please fill in "${{labelText}}" to continue.`;
          inp.parentElement?.appendChild(err);
          inp.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
          inp.focus();
          window.GravoraApp?.showToast(err.textContent);
          const clearErr = () => {{ inp.style.borderColor = ''; err.remove(); inp.removeEventListener('input', clearErr); }};
          inp.addEventListener('input', clearErr);
          return false;
        }}
      }}
      return true;
    }}

    function orderPdpOnWhatsApp() {{
      if (!validatePdpPersonalization()) return;
      const state = getPdpConfigState();
      if (window.GravoraConfigurator) {{
        const check = window.GravoraConfigurator.validateState(currentProduct, state);
        if (!check.valid) {{
          window.GravoraApp?.showToast(check.message);
          if (check.sectionId) document.getElementById(check.sectionId)?.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
          return;
        }}
      }}
      window.GravoraCart?.orderDirectProductOnWhatsApp(currentProduct, state);
    }}

    function buyNowPdp() {{
      if (!validatePdpPersonalization()) return;
      const state = getPdpConfigState();
      if (window.GravoraConfigurator) {{
        const check = window.GravoraConfigurator.validateState(currentProduct, state);
        if (!check.valid) {{
          window.GravoraApp?.showToast(check.message);
          if (check.sectionId) document.getElementById(check.sectionId)?.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
          return;
        }}
      }}
      const pin = document.getElementById('pdpPinInput')?.value || '';
      if (window.GravoraCart && typeof window.GravoraCart.startBuyNow === 'function') {{
        window.GravoraCart.startBuyNow(currentProduct, selectedVariant, state.customization, currentQty, selectedAssembly, selectedOptions, pin);
      }}
    }}

    function submitPdpWhatsAppOrder() {{
      buyNowPdp();
    }}

    function addPdpToCart() {{
      if (!validatePdpPersonalization()) return;
      const state = getPdpConfigState();
      if (window.GravoraConfigurator) {{
        const check = window.GravoraConfigurator.validateState(currentProduct, state);
        if (!check.valid) {{
          window.GravoraApp?.showToast(check.message);
          if (check.sectionId) document.getElementById(check.sectionId)?.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
          return;
        }}
      }}
      GravoraCart.addItem(currentProduct, selectedVariant, state.customization, currentQty, selectedAssembly, selectedOptions);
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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>Loading Creation — GRAVORA</title>
  <script>
    const path = window.location.pathname;
    const base = path.includes('/Gravora_/') ? '/Gravora_/' : '/';
    window.GRAVORA_BASE_PATH = base;
    const match = path.match(/\\/products\\/([^\\/]+)/);
    if (match && match[1]) {{
      const slug = decodeURIComponent(match[1]);
      window.location.replace(base + 'products/?product=' + encodeURIComponent(slug));
    }}
  </script>
  <link rel="stylesheet" href="css/styles.css?v=20261205_v27">
  <link rel="stylesheet" href="css/responsive.css?v=20261205_v27">
</head>
<body style="min-height: 100vh; display: flex; flex-direction: column;">
  <div style="margin: auto; text-align: center; padding: 60px 20px;">
    <img id="nfLogo" src="assets/gravora-logo.png" alt="GRAVORA" style="height: 54px; margin: 0 auto 24px;" onerror="this.style.display='none'">
    <h1 style="font-size: 2.25rem; margin-bottom: 12px;">Creation Not Found</h1>
    <p style="color: var(--gray-brown-muted); margin-bottom: 24px;">The page or product link you followed may have moved or been renamed.</p>
    <div style="display: flex; gap: 12px; justify-content: center;">
      <a id="nfHomeLink" href="index.html" class="btn btn-primary">Return to Homepage</a>
      <a id="nfCatLink" href="products/" class="btn btn-secondary">Explore Catalog</a>
    </div>
  </div>
  <script>
    (function() {{
      const b = window.GRAVORA_BASE_PATH || '/';
      const logo = document.getElementById('nfLogo');
      const home = document.getElementById('nfHomeLink');
      const cat = document.getElementById('nfCatLink');
      if (logo && b !== '/') logo.src = b + 'assets/gravora-logo.png';
      if (home) home.href = b + 'index.html';
      if (cat) cat.href = b + 'products/';
    }})();
  </script>
</body>
</html>
"""
    with open('404.html', 'w', encoding='utf-8') as f:
        f.write(html_404)
    print('Generated 404.html successfully!')

generate_404_page()

from generate_extra_pages import generate_extra_pages
generate_extra_pages("20261204_v22")

def generate_sitemap():
    urls = [
        f"{SITE_URL}/",
        f"{SITE_URL}/products/",
        f"{SITE_URL}/how-to-order/",
        f"{SITE_URL}/custom-orders/",
        f"{SITE_URL}/contact/",
        f"{SITE_URL}/policies/shipping/",
        f"{SITE_URL}/policies/returns/",
        f"{SITE_URL}/policies/privacy/",
        f"{SITE_URL}/policies/terms/",
    ]
    for p in products:
        urls.append(f"{SITE_URL}/products/{p['slug']}/")
    items = "\n".join([f"  <url><loc>{html.escape(u)}</loc></url>" for u in urls])
    xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{items}
</urlset>
"""
    with open("sitemap.xml", "w", encoding="utf-8") as f:
        f.write(xml)
    print(f"Generated sitemap.xml with {len(urls)} URLs!")

generate_sitemap()
