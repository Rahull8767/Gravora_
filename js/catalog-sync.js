/**
 * GRAVORA — LIVE STOREFRONT CATALOG & PRICING SYNCHRONIZATION
 * Fetches live catalog updates (prices, titles, variants, new products, photos)
 * from Supabase Cloud `catalog_state` and updates all storefront DOM elements.
 */

(function() {
  'use strict';

  function resolveImgUrl(rawUrl, basePath) {
    if (window.GravoraImages && typeof window.GravoraImages.resolveUrl === 'function') {
      return window.GravoraImages.resolveUrl(rawUrl, basePath);
    }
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

  function getStartingPrice(product) {
    if (window.GravoraConfigurator && typeof window.GravoraConfigurator.getMinPrice === 'function') {
      return window.GravoraConfigurator.getMinPrice(product);
    }
    const basePrice = Number(product?.price) || 0;
    const variantPrices = (Array.isArray(product?.variants) ? product.variants : [])
      .map(variant => basePrice + (Number(variant.priceOffset) || 0))
      .filter(price => price > 0);
    return variantPrices.length ? Math.min(...variantPrices) : basePrice;
  }

  function getPriceLabel(product) {
    const price = getStartingPrice(product);
    return price > 0 ? `From ₹${new Intl.NumberFormat('en-IN').format(price)}` : 'Price on request';
  }

  window.GravoraPricing = { getStartingPrice, getPriceLabel };

  function buildProductCardHtml(p, basePath) {
    const rawPrimary = (p.images && p.images[0]) ? p.images[0].url : `${basePath}assets/hero-multi-material.jpg`;
    const imgInfo = window.GravoraImages?.srcset
      ? window.GravoraImages.srcset(rawPrimary, '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 320px', basePath)
      : { src: resolveImgUrl(rawPrimary, basePath), srcset: '' };
    const productHref = `${basePath}products/${encodeURIComponent(p.slug)}/`;
    const isConfigurable = window.GravoraConfigurator
      ? window.GravoraConfigurator.isConfigurableProduct(p)
      : Boolean((p.variants && p.variants.length > 0) || p.isPersonalizable || p.assemblyConfig?.enabled || (p.optionGroups && p.optionGroups.length > 0));
    const ctaLabel = isConfigurable ? 'Choose Options' : 'Add to Cart';

    return `
      <article class="product-card" data-id="${escapeHtml(p.id)}" data-category="${escapeHtml(p.category)}" data-family="${escapeHtml(p.familyId || '')}" data-material="${escapeHtml(p.materialCategory || 'wood')}" data-price="${getStartingPrice(p)}" data-personalizable="${p.isPersonalizable ? 'true' : 'false'}" data-concept="false">
        <div class="card-media">
          <a href="${productHref}" aria-label="${escapeHtml(p.name)}">
            <img src="${escapeHtml(imgInfo.src)}" ${imgInfo.srcset ? `srcset="${escapeHtml(imgInfo.srcset)}" sizes="${escapeHtml(imgInfo.sizes)}"` : ''} width="400" height="400" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async">
          </a>
          <button class="wishlist-toggle" data-slug="${escapeHtml(p.slug)}" onclick="GravoraWishlist.toggle('${escapeHtml(p.slug)}')" aria-label="Save to wishlist">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
        </div>
        <div class="card-body">
          <h3 class="card-title">
            <a href="${productHref}">${escapeHtml(p.name)}</a>
          </h3>
          <a href="${productHref}#customerReviewsSection" class="card-rating" data-product-id="${escapeHtml(p.id)}" style="display: none;"></a>
          <div class="card-price-row">
            <span class="card-price">${escapeHtml(getPriceLabel(p))}</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-primary btn-sm btn-add-cart" onclick="GravoraCart.addFromCard(window.GRAVORA_PRODUCTS.find(x => x.id === '${escapeHtml(p.id)}'))">
              ${ctaLabel}
            </button>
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
      card.dataset.family = p.familyId || '';
      card.dataset.material = p.materialCategory || 'wood';
      card.dataset.price = String(getStartingPrice(p));
      card.dataset.personalizable = p.isPersonalizable ? 'true' : 'false';

      const matEl = card.querySelector('.card-material');
      if (matEl) matEl.textContent = (p.materialCategory || 'WOOD').toUpperCase();

      const titleLink = card.querySelector('.card-title a');
      if (titleLink) titleLink.textContent = p.name;

      const descEl = card.querySelector('.card-desc');
      if (descEl && p.shortDescription) descEl.textContent = p.shortDescription;

      const priceEl = card.querySelector('.card-price');
      if (priceEl) priceEl.textContent = getPriceLabel(p);

      const ctaBtn = card.querySelector('.btn-add-cart');
      if (ctaBtn) {
        const isConfigurable = window.GravoraConfigurator
          ? window.GravoraConfigurator.isConfigurableProduct(p)
          : Boolean((p.variants && p.variants.length > 0) || p.isPersonalizable || p.assemblyConfig?.enabled || (p.optionGroups && p.optionGroups.length > 0));
        ctaBtn.textContent = isConfigurable ? 'Choose Options' : 'Add to Cart';
      }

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
          if (grid === homeGrid) {
            if (!p.featured || existingIds.size >= 8) return;
          }
          grid.insertAdjacentHTML('beforeend', buildProductCardHtml(p, basePath));
          existingIds.add(p.id);
          added = true;
        }
      });

      if (added && grid === catalogGrid) {
        if (typeof window.updateFilterApplyCount === 'function') window.updateFilterApplyCount();
        if (typeof window.applyCatalogFilters === 'function') window.applyCatalogFilters(false);
      }
    });
  }

  function isProductPublishable(p) {
    if (!p || !p.id || !p.slug) return false;
    const status = String(p.publishStatus || p.status || 'published').toLowerCase();
    if (status === 'draft' || status === 'hidden' || status === 'archived') return false;
    if (p.isAvailable === false) return false;
    if (getStartingPrice(p) <= 0) return false;
    const primaryUrl = p.images?.[0]?.url;
    if (!primaryUrl) return false;
    return true;
  }

  function applyLiveCatalog(rawProducts) {
    if (!Array.isArray(rawProducts)) return;
    const products = rawProducts.filter(isProductPublishable).map(p => {
      const cleanStr = (s) => typeof s === 'string' ? s.replace(/\[OWNER TO FILL\]\s*/gi, '').trim() : s;
      if (p.material && String(p.material).includes('OWNER TO FILL')) p.material = cleanStr(p.material) || 'Handcrafted Material';
      if (p.dimensions && String(p.dimensions).includes('OWNER TO FILL')) p.dimensions = cleanStr(p.dimensions) || '';
      if (p.description && String(p.description).includes('OWNER TO FILL')) p.description = cleanStr(p.description);
      return p;
    });

    // Preserve bundled V3 metadata when cloud catalog_state still holds an older V2 record
    const bundledMap = new Map((window.GRAVORA_PRODUCTS || []).map(bp => [bp.id, bp]));
    products.forEach(p => {
      const bp = bundledMap.get(p.id);
      if (!bp) return;
      if (p.familyId === undefined && bp.familyId) p.familyId = bp.familyId;
      if (p.familyName === undefined && bp.familyName) p.familyName = bp.familyName;
      if (p.modelName === undefined && bp.modelName) p.modelName = bp.modelName;
      if (p.assemblyConfig === undefined && bp.assemblyConfig) p.assemblyConfig = bp.assemblyConfig;
      if (p.optionGroups === undefined && Array.isArray(bp.optionGroups)) p.optionGroups = bp.optionGroups;
      if (p.manufacturingDays === undefined && bp.manufacturingDays) p.manufacturingDays = bp.manufacturingDays;
    });

    // Clean any legacy inline (+₹...) suffixes on variant names
    if (window.GravoraConfigurator && typeof window.GravoraConfigurator.cleanLabel === 'function') {
      products.forEach(p => {
        if (Array.isArray(p.variants)) {
          p.variants.forEach(v => {
            if (v && v.name) v.name = window.GravoraConfigurator.cleanLabel(v.name);
          });
        }
      });
    }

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
    if (Array.isArray(window.GRAVORA_FAMILIES)) {
      const famMap = new Map(window.GRAVORA_FAMILIES.map(f => [f.id, f]));
      products.forEach(p => {
        if (p.familyId && !famMap.has(p.familyId)) {
          famMap.set(p.familyId, {
            id: p.familyId,
            name: p.familyName || p.familyId.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
            category: p.category || '3D Models & DIY Kits',
            image: (p.images && p.images[0] && p.images[0].url) ? p.images[0].url : ''
          });
        }
      });
      window.GRAVORA_FAMILIES = Array.from(famMap.values());
    }
    syncProductCardsDom(products);

    if (typeof window.syncPdpFromCatalog === 'function') {
      window.syncPdpFromCatalog(products);
    }

    if (window.GravoraReviews && typeof window.GravoraReviews.syncProductRatings === 'function') {
      window.GravoraReviews.syncProductRatings();
    }

    if (window.GravoraCart) {
      window.GravoraCart.updateBadges?.();
      window.GravoraCart.renderDrawer?.();
    }
    if (window.GravoraWishlist) {
      window.GravoraWishlist.updateBadges?.();
      window.GravoraWishlist.renderDrawer?.();
    }
    if (typeof window.updateFilterApplyCount === 'function') window.updateFilterApplyCount();
    if (typeof window.applyCatalogFilters === 'function') window.applyCatalogFilters(false);
  }

  async function initCatalogSync() {
    // Render the bundled catalog immediately; Supabase remains the live source of truth.
    if (Array.isArray(window.GRAVORA_PRODUCTS) && window.GRAVORA_PRODUCTS.length > 0) {
      const validBundled = window.GRAVORA_PRODUCTS.filter(isProductPublishable);
      window.GRAVORA_PRODUCTS = validBundled;
      syncProductCardsDom(validBundled);
      if (typeof window.syncPdpFromCatalog === 'function') {
        window.syncPdpFromCatalog(validBundled);
      }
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

      if (error) {
        console.warn('[Gravora] Live catalog sync failed; using bundled catalog:', error.message || error);
        return;
      }
      if (data && Array.isArray(data.products)) {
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
