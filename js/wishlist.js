/**
 * GRAVORA — WISHLIST MODULE
 * LocalStorage persistence for customer wishlist without requiring an account.
 */

const WISHLIST_STORAGE_KEY = 'gravora_wishlist_v1';

window.GravoraWishlist = {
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
      window.dispatchEvent(new CustomEvent('gravora:wishlist-updated', { detail: { slugs } }));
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
    document.querySelectorAll('.wishlist-count-badge').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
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

    container.innerHTML = wishlistProducts.map(p => `
      <div class="drawer-item">
        <img class="drawer-item-img" src="${p.images[0]?.url || 'assets/hero-multi-material.jpg'}" alt="${p.name}">
        <div class="drawer-item-info">
          <h4><a href="${window.GRAVORA_BASE_PATH || ''}products/${p.slug}/">${p.name}</a></h4>
          <div class="drawer-item-variant">${p.material}</div>
          <div class="drawer-item-price">₹${p.price}</div>
          <div style="margin-top: 8px; display: flex; gap: 8px;">
            <button class="btn btn-primary btn-sm" style="padding: 4px 10px; font-size: 0.75rem;" onclick="GravoraCart.addItem(window.GRAVORA_PRODUCTS.find(x => x.slug === '${p.slug}')); GravoraWishlist.closeDrawer();">Move to Cart</button>
          </div>
        </div>
        <button class="drawer-item-remove" onclick="GravoraWishlist.toggle('${p.slug}'); GravoraWishlist.renderDrawer();" aria-label="Remove item" title="Remove">✕</button>
      </div>
    `).join('');
  },

  openDrawer: function() {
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
      backdrop.classList.remove('active');
      document.body.style.overflow = '';
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  GravoraWishlist.updateBadges();
  GravoraWishlist.updateToggles();
});
