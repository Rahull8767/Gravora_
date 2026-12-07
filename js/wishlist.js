/**
 * GRAVORA — WISHLIST MODULE
 * LocalStorage persistence for customer wishlist without requiring an account.
 */

const WISHLIST_STORAGE_KEY = 'gravora_wishlist_v1';

window.GravoraWishlist = {
  getBasePath: function() {
    if (typeof window.GRAVORA_BASE_PATH === 'string') {
      return window.GRAVORA_BASE_PATH;
    }
    const path = window.location.pathname || '';
    if (path.includes('/products/') && path.split('/').filter(Boolean).length > 1) {
      return '../../';
    } else if (path.includes('/products/') || path.includes('/admin/')) {
      return '../';
    }
    return '';
  },

  resolveImage: function(imgUrl) {
    const base = this.getBasePath();
    if (window.GravoraImages && typeof window.GravoraImages.thumb === 'function') {
      return window.GravoraImages.thumb(imgUrl, base);
    }
    if (!imgUrl) return base + 'assets/wooden-vintage-roadster.png';
    if (imgUrl.startsWith('http://') || imgUrl.startsWith('https://') || imgUrl.startsWith('data:')) {
      return imgUrl;
    }
    const normalized = (typeof window.gravoraNormalizeImage === 'function') ? window.gravoraNormalizeImage(imgUrl) : imgUrl;
    const clean = normalized.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');
    return base + clean;
  },

  getSlugs: function() {
    try {
      const data = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error reading wishlist', e);
      return [];
    }
  },

  saveSlugs: function(slugs) {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(slugs));
      this.updateBadges();
      this.updateToggles();
      if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('gravora:wishlist-updated', { detail: { slugs } }));
      }
    } catch (e) {
      console.error('Error saving wishlist', e);
    }
  },

  isWishlisted: function(slug) {
    return this.getSlugs().includes(slug);
  },

  toggle: function(slug) {
    let slugs = this.getSlugs();
    const index = slugs.indexOf(slug);
    let added = false;

    if (index > -1) {
      slugs.splice(index, 1);
      window.GravoraApp?.showToast('Removed from wishlist');
    } else {
      slugs.push(slug);
      added = true;
      window.GravoraApp?.showToast('Saved to your wishlist');
    }

    this.saveSlugs(slugs);
    return added;
  },

  getItemCount: function() {
    return this.getSlugs().length;
  },

  updateBadges: function() {
    const count = this.getItemCount();
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('.wishlist-count-badge').forEach(el => {
        el.textContent = count;
        el.style.display = count > 0 ? 'inline-flex' : 'none';
      });
    }
    let drawerTitleEl = null;
    if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
      drawerTitleEl = document.querySelector('#wishlistDrawer .drawer-title, #wishlistDrawer .drawer-header h3');
      if (drawerTitleEl) {
        drawerTitleEl.innerHTML = `Saved Items <span class="drawer-count-pill" id="wishlistDrawerCount">${count} ${count === 1 ? 'item' : 'items'}</span>`;
        const pill = drawerTitleEl.querySelector('.drawer-count-pill');
        if (pill) pill.style.display = count > 0 ? 'inline-flex' : 'none';
      }
    }
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const drawerCountEl = document.getElementById('wishlistDrawerCount');
      if (drawerCountEl && !drawerTitleEl) {
        drawerCountEl.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
        drawerCountEl.style.display = count > 0 ? 'inline-flex' : 'none';
      }
    }
  },

  updateToggles: function() {
    const slugs = this.getSlugs();
    document.querySelectorAll('.wishlist-toggle[data-slug]').forEach(btn => {
      const slug = btn.dataset.slug;
      if (slugs.includes(slug)) {
        btn.classList.add('active');
        btn.setAttribute('aria-label', 'Remove from wishlist');
      } else {
        btn.classList.remove('active');
        btn.setAttribute('aria-label', 'Add to wishlist');
      }
    });
  },

  renderDrawer: function() {
    const container = document.getElementById('wishlistDrawerItems');
    if (!container) return;

    const slugs = this.getSlugs();
    this.updateBadges();

    if (slugs.length === 0) {
      container.innerHTML = `
        <div class="drawer-empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
          <h4>Your wishlist is empty</h4>
          <p>Tap the heart icon on any product to save items for later.</p>
          <a href="${window.GRAVORA_BASE_PATH || ''}#shop" class="btn btn-primary btn-sm" onclick="GravoraWishlist.closeDrawer()">Browse Creations</a>
        </div>
      `;
      return;
    }

    const allProducts = window.GRAVORA_PRODUCTS || [];
    const wishlistProducts = allProducts.filter(p => slugs.includes(p.slug));

    const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23efe8dd'/%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='12' fill='%2371685f'%3EGravora%3C/text%3E%3C/svg%3E";
    const esc = (s) => (window.GravoraApp && typeof window.GravoraApp.escapeHtml === 'function')
      ? window.GravoraApp.escapeHtml(s)
      : String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    container.innerHTML = wishlistProducts.map(p => {
      const priceText = window.GravoraPricing?.getPriceLabel
        ? window.GravoraPricing.getPriceLabel(p)
        : `₹${p.price}`;
      return `
      <div class="drawer-item">
        <img class="drawer-item-img" src="${esc(this.resolveImage(p.images?.[0]?.url))}" alt="${esc(p.name)}" onerror="this.onerror=null; this.src='${fallbackSvg}';">
        <div class="drawer-item-info">
          <h4><a href="${this.getBasePath()}products/${encodeURIComponent(p.slug)}/">${esc(p.name)}</a></h4>
          <div class="drawer-item-variant">${esc(p.material)}</div>
          <div class="drawer-item-price">${esc(priceText)}</div>
          <div style="margin-top: 8px; display: flex; gap: 8px;">
            <button class="btn btn-primary btn-sm" style="padding: 4px 10px; font-size: 0.75rem;" onclick="GravoraCart.addFromCard(window.GRAVORA_PRODUCTS.find(x => x.slug === '${esc(p.slug)}')); GravoraWishlist.closeDrawer();">Move to Cart</button>
          </div>
        </div>
        <button class="drawer-item-remove" onclick="GravoraWishlist.toggle('${esc(p.slug)}'); GravoraWishlist.renderDrawer();" aria-label="Remove item" title="Remove">✕</button>
      </div>
    `;
    }).join('');
  },

  openDrawer: function() {
    if (typeof window.GravoraApp?.closeMobileMenu === 'function') {
      window.GravoraApp.closeMobileMenu();
    }
    window.GravoraCart?.closeDrawer();
    const drawer = document.getElementById('wishlistDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    if (drawer && backdrop) {
      this.renderDrawer();
      drawer.classList.add('active');
      backdrop.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  closeDrawer: function() {
    const drawer = document.getElementById('wishlistDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    if (drawer && backdrop) {
      drawer.classList.remove('active');
      const mobileNavOpen = document.getElementById('mobileNavDrawer')?.classList.contains('active');
      const cartOpen = document.getElementById('cartDrawer')?.classList.contains('active');
      if (!mobileNavOpen && !cartOpen) {
        backdrop.classList.remove('active');
        document.body.style.overflow = '';
      }
    }
  }
};

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    GravoraWishlist.updateBadges();
    GravoraWishlist.updateToggles();
    GravoraWishlist.renderDrawer();
  });
}
