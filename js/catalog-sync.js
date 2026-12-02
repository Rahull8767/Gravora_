/**
 * GRAVORA — LIVE STOREFRONT CATALOG & PRICING SYNCHRONIZATION
 * Fetches live catalog updates (prices, titles, variants, new products, photos)
 * from Supabase Cloud `catalog_state` and updates all storefront DOM elements.
 */

(function() {
  'use strict';

  function resolveImgUrl(rawUrl, basePath) {
    if (!rawUrl || typeof rawUrl !== 'string') return `${basePath}assets/hero-multi-material.jpg`;
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('data:')) {
      return rawUrl;
    }
    const clean = rawUrl.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');
    return `${basePath}${clean.startsWith('assets/') ? clean : 'assets/' + clean}`;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPriceNote(rawNote) {
    if (!rawNote) return 'From';
    if (rawNote.includes('Starting') || rawNote.includes('Kit')) return 'From';
    return rawNote;
  }

  function buildProductCardHtml(p, basePath) {
    const primaryImg = (p.images && p.images[0]) ? resolveImgUrl(p.images[0].url, basePath) : `${basePath}assets/hero-multi-material.jpg`;
    let badgeHtml = '<span class="badge badge-available">Available</span>';
    if (p.isPersonalizable) {
      badgeHtml += ' <span class="badge badge-custom">Custom</span>';
    }
    const priceNote = formatPriceNote(p.priceNote);
    const productHref = `${basePath}products/?q=${encodeURIComponent(p.name)}`;

    return `
      <article class="product-card" data-id="${escapeHtml(p.id)}" data-category="${escapeHtml(p.category)}" data-material="${escapeHtml(p.materialCategory || 'wood')}" data-price="${p.price}" data-personalizable="${p.isPersonalizable ? 'true' : 'false'}" data-concept="false">
        <div class="card-media">
          <a href="${productHref}" aria-label="${escapeHtml(p.name)}">
            <img src="${primaryImg}" alt="${escapeHtml(p.name)}" loading="lazy">
          </a>
          <div class="card-badges">
            ${badgeHtml}
          </div>
          <button class="wishlist-toggle" data-slug="${escapeHtml(p.slug)}" onclick="GravoraWishlist.toggle('${escapeHtml(p.slug)}')" aria-label="Save to wishlist">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
        </div>
        <div class="card-body">
          <div class="card-material">${escapeHtml((p.materialCategory || 'wood').toUpperCase())}</div>
          <h3 class="card-title">
            <a href="${productHref}">${escapeHtml(p.name)}</a>
          </h3>
          <a href="${productHref}#customerReviewsSection" class="card-rating" data-product-id="${escapeHtml(p.id)}" aria-label="No reviews yet" title="No reviews yet">
            <span class="rating-val" style="font-size: 0.75rem; color: var(--bronze-gold); font-weight: 600;">★ No reviews yet</span>
          </a>
          <p class="card-desc">${escapeHtml(p.shortDescription || '')}</p>
          <div class="card-price-row">
            <span class="card-price-label">${escapeHtml(priceNote)}:</span>
            <span class="card-price">₹${p.price}</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-primary btn-sm btn-add-cart" onclick="GravoraCart.addItem(window.GRAVORA_PRODUCTS.find(x => x.id === '${escapeHtml(p.id)}'))">
              Add to Cart
            </button>
            <a href="${productHref}" class="btn btn-ghost btn-sm btn-view-details">
              Details →
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function syncProductCardsDom(products) {
    if (!Array.isArray(products) || products.length === 0) return;
    const basePath = window.GRAVORA_BASE_PATH || '';
    const productMap = new Map(products.map(p => [p.id, p]));

    // 1. Update all existing rendered product cards on the page
    document.querySelectorAll('.product-card[data-id]').forEach(card => {
      const id = card.dataset.id;
      const p = productMap.get(id);
      if (!p) {
        // Product removed in Admin
        card.style.display = 'none';
        return;
      }

      card.dataset.category = p.category || '';
      card.dataset.material = p.materialCategory || 'wood';
      card.dataset.price = String(p.price);
      card.dataset.personalizable = p.isPersonalizable ? 'true' : 'false';

      const matEl = card.querySelector('.card-material');
      if (matEl) matEl.textContent = (p.materialCategory || 'WOOD').toUpperCase();

      const titleLink = card.querySelector('.card-title a');
      if (titleLink) titleLink.textContent = p.name;

      const descEl = card.querySelector('.card-desc');
      if (descEl && p.shortDescription) descEl.textContent = p.shortDescription;

      const priceLabelEl = card.querySelector('.card-price-label');
      if (priceLabelEl) priceLabelEl.textContent = `${formatPriceNote(p.priceNote)}:`;

      const priceEl = card.querySelector('.card-price');
      if (priceEl) priceEl.textContent = `₹${p.price}`;

      // Update primary image if changed (e.g. cloud upload or re-ordered primary photo)
      if (p.images && p.images[0] && p.images[0].url) {
        const rawUrl = p.images[0].url;
        const resolved = resolveImgUrl(rawUrl, basePath);
        const imgEl = card.querySelector('.card-media img');
        const picEl = imgEl ? imgEl.closest('picture') : null;
        const sourceEl = picEl ? picEl.querySelector('source') : null;

        if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('data:')) {
          if (sourceEl) sourceEl.srcset = resolved;
          if (imgEl) imgEl.src = resolved;
        } else if (imgEl) {
          const currentFile = (imgEl.getAttribute('src') || '').split('/').pop().replace(/-\d+w\.webp$/i, '');
          const nextFile = rawUrl.split('/').pop().replace(/\.[^.]+$/, '');
          if (currentFile && nextFile && !currentFile.includes(nextFile)) {
            if (sourceEl) sourceEl.srcset = resolved;
            imgEl.src = resolved;
          }
        }
      }
    });

    // 2. Append newly created products on Catalog Grid & Homepage Grid
    const catalogGrid = document.getElementById('catalogProductGrid');
    const homeGrid = document.getElementById('homeProductGrid');

    [catalogGrid, homeGrid].forEach(grid => {
      if (!grid) return;
      const existingIds = new Set(Array.from(grid.querySelectorAll('.product-card[data-id]')).map(c => c.dataset.id));
      let added = false;

      products.forEach(p => {
        if (!existingIds.has(p.id)) {
          if (grid === homeGrid && !p.featured) return;
          grid.insertAdjacentHTML('beforeend', buildProductCardHtml(p, basePath));
          added = true;
        }
      });

      if (added && grid === catalogGrid) {
        if (typeof window.updateFilterApplyCount === 'function') window.updateFilterApplyCount();
        if (typeof window.applyCatalogFilters === 'function') window.applyCatalogFilters(false);
      }
    });
  }

  function applyLiveCatalog(products) {
    if (!Array.isArray(products) || products.length === 0) return;

    // Normalize image URLs if helper exists
    if (typeof window.gravoraNormalizeImage === 'function') {
      products.forEach(p => {
        if (Array.isArray(p.images)) {
          p.images.forEach(img => {
            if (img && img.url) img.url = window.gravoraNormalizeImage(img.url);
          });
        }
      });
    }

    window.GRAVORA_PRODUCTS = products;
    try {
      localStorage.setItem('gravora_custom_catalog', JSON.stringify(products));
    } catch (e) {}

    syncProductCardsDom(products);

    if (typeof window.syncPdpFromCatalog === 'function') {
      window.syncPdpFromCatalog(products);
    }

    if (window.GravoraReviews && typeof window.GravoraReviews.syncProductRatings === 'function') {
      window.GravoraReviews.syncProductRatings();
    }

    if (window.GravoraCart && typeof window.GravoraCart.render === 'function') {
      window.GravoraCart.updateBadge?.();
    }
  }

  async function initCatalogSync() {
    // 1. Immediately sync DOM with any localStorage-backed GRAVORA_PRODUCTS
    if (Array.isArray(window.GRAVORA_PRODUCTS) && window.GRAVORA_PRODUCTS.length > 0) {
      syncProductCardsDom(window.GRAVORA_PRODUCTS);
    }

    // 2. Fetch latest live catalog from Supabase Cloud
    const supabase = window.GravoraSupabase?.getClient();
    if (!supabase) return;

    try {
      const { data, error } = await supabase
        .from('catalog_state')
        .select('products')
        .eq('id', 'main')
        .maybeSingle();

      if (!error && data && Array.isArray(data.products) && data.products.length > 0) {
        applyLiveCatalog(data.products);
      }
    } catch (err) {
      console.warn('[Gravora] Live catalog sync skipped:', err);
    }
  }

  window.GravoraCatalogSync = {
    init: initCatalogSync,
    applyLiveCatalog: applyLiveCatalog
  };

  document.addEventListener('DOMContentLoaded', initCatalogSync);
})();
