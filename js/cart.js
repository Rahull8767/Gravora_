/**
 * GRAVORA — CART MODULE
 * Manages shopping cart with localStorage persistence and WhatsApp order formatting.
 * BUSINESS MODEL: NO ONLINE PAYMENTS. Checkout action sends structured WhatsApp order enquiry.
 */

const CART_STORAGE_KEY = 'gravora_cart_v1';

window.GravoraCart = {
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
    if (!imgUrl) return base + 'assets/wooden-vintage-roadster.png';
    if (imgUrl.startsWith('http://') || imgUrl.startsWith('https://') || imgUrl.startsWith('data:')) {
      return imgUrl;
    }
    const normalized = (typeof window.gravoraNormalizeImage === 'function') ? window.gravoraNormalizeImage(imgUrl) : imgUrl;
    const clean = normalized.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');
    return base + clean;
  },

  getItems: function() {
    try {
      const data = localStorage.getItem(CART_STORAGE_KEY);
      const items = data ? JSON.parse(data) : [];

      // Automatically sync latest catalog prices and self-heal image paths
      if (window.GRAVORA_PRODUCTS && Array.isArray(window.GRAVORA_PRODUCTS)) {
        let modified = false;
        items.forEach(item => {
          const prod = window.GRAVORA_PRODUCTS.find(p => p.id === item.productId || p.slug === item.slug);
          if (prod) {
            let variantOffset = 0;
            let targetImage = (prod.images && prod.images[0]) ? prod.images[0].url : '';
            if (item.variantId && prod.variants) {
              const v = prod.variants.find(x => x.id === item.variantId || x.name === item.variantName);
              if (v) {
                variantOffset = v.priceOffset || 0;
                if (v.image) targetImage = v.image;
              }
            }
            const currentUnit = (prod.price || 0) + variantOffset;
            if (currentUnit > 0 && item.unitPrice !== currentUnit) {
              item.unitPrice = currentUnit;
              item.lineTotal = currentUnit * (item.quantity || 1);
              modified = true;
            }

            const cleanTarget = targetImage ? ((typeof window.gravoraNormalizeImage === 'function') ? window.gravoraNormalizeImage(targetImage) : targetImage).replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '') : '';
            const normalizedItemImg = (typeof window.gravoraNormalizeImage === 'function') ? window.gravoraNormalizeImage(item.image) : item.image;
            
            if (cleanTarget && (!item.image || item.image.includes('undefined') || item.image.includes('2026') || item.image.includes('ChatGPT') || item.image !== cleanTarget)) {
              item.image = cleanTarget;
              modified = true;
            } else if (normalizedItemImg && normalizedItemImg !== item.image) {
              item.image = normalizedItemImg;
              modified = true;
            }
          }
        });
        if (modified) {
          localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
        }
      }
      return items;
    } catch (e) {
      console.error('Error reading cart from localStorage', e);
      return [];
    }
  },

  saveItems: function(items) {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      this.updateBadges();
      if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('gravora:cart-updated', { detail: { items } }));
      }
    } catch (e) {
      console.error('Error saving cart to localStorage', e);
    }
  },

  addItem: function(product, variant, customization, quantity) {
    const items = this.getItems();
    const qty = Math.min(50, Math.max(1, Math.floor(Number(quantity)) || 1));
    const variantId = variant ? variant.id : 'default';
    const variantName = variant ? variant.name : 'Standard';
    const variantPriceOffset = variant ? (variant.priceOffset || 0) : 0;
    const unitPrice = (product.price || 0) + variantPriceOffset;
    const rawImage = (variant && variant.image) ? variant.image : (product.images && product.images[0] ? product.images[0].url : 'assets/hero-multi-material.jpg');
    const itemImage = rawImage.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');

    // Create a key based on product ID, variant, and serialized customization to merge duplicates
    const customKey = customization ? JSON.stringify(customization) : '';
    const existingIndex = items.findIndex(i => i.productId === product.id && i.variantId === variantId && JSON.stringify(i.customization || {}) === customKey);

    if (existingIndex > -1) {
      items[existingIndex].quantity = Math.min(50, items[existingIndex].quantity + qty);
      items[existingIndex].lineTotal = items[existingIndex].quantity * items[existingIndex].unitPrice;
    } else {
      items.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        material: product.material,
        variantId: variantId,
        variantName: variantName,
        customization: customization || {},
        unitPrice: unitPrice,
        quantity: qty,
        lineTotal: unitPrice * qty,
        image: itemImage,
        isConcept: false
      });
    }

    this.saveItems(items);
    this.renderDrawer();
    this.openDrawer();
    window.GravoraApp?.showToast(`Added ${product.name} to cart`);
  },

  updateQuantity: function(index, quantity) {
    const items = this.getItems();
    let newQty = Math.floor(Number(quantity));
    if (isNaN(newQty) || newQty <= 0) {
      this.removeItem(index);
      return;
    }
    newQty = Math.min(50, newQty);
    if (items[index]) {
      items[index].quantity = newQty;
      items[index].lineTotal = items[index].quantity * items[index].unitPrice;
      this.saveItems(items);
      this.renderDrawer();
    }
  },

  removeItem: function(index) {
    const items = this.getItems();
    if (index >= 0 && index < items.length) {
      const removed = items.splice(index, 1);
      this.saveItems(items);
      this.renderDrawer();
      window.GravoraApp?.showToast(`Removed item from cart`);
    }
  },

  clearCart: function() {
    this.saveItems([]);
    this.renderDrawer();
  },

  getItemCount: function() {
    return this.getItems().reduce((sum, item) => sum + item.quantity, 0);
  },

  getSubtotal: function() {
    return this.getItems().reduce((sum, item) => sum + item.lineTotal, 0);
  },

  updateBadges: function() {
    const count = this.getItemCount();
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('.cart-count-badge').forEach(el => {
        el.textContent = count;
        el.style.display = count > 0 ? 'inline-flex' : 'none';
      });
    }
    let drawerTitleEl = null;
    if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
      drawerTitleEl = document.querySelector('#cartDrawer .drawer-title, #cartDrawer .drawer-header h3');
      if (drawerTitleEl) {
        drawerTitleEl.innerHTML = `Shopping Cart <span class="drawer-count-pill" id="cartDrawerCount">${count} ${count === 1 ? 'item' : 'items'}</span>`;
        const pill = drawerTitleEl.querySelector('.drawer-count-pill');
        if (pill) pill.style.display = count > 0 ? 'inline-flex' : 'none';
      }
    }
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const drawerCountEl = document.getElementById('cartDrawerCount');
      if (drawerCountEl && !drawerTitleEl) {
        drawerCountEl.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
        drawerCountEl.style.display = count > 0 ? 'inline-flex' : 'none';
      }
      const subtotalEl = document.getElementById('cartDrawerSubtotal');
      if (subtotalEl) {
        subtotalEl.textContent = `₹${this.getSubtotal()}`;
      }
      const previewEl = document.getElementById('coSubtotalPreview');
      if (previewEl) {
        previewEl.textContent = `₹${this.getSubtotal()}`;
      }
    }
  },

  /**
   * Constructs the structured WhatsApp Order Request message
   * Preserves honesty: Clearly states delivery charges and total are to be confirmed by Gravora.
   */
  generateWhatsAppMessage: function(customerDetails) {
    const items = this.getItems();
    if (items.length === 0) return '';

    const lines = [
      'Hello Gravora!',
      '',
      'I would like to place an order request for these products:',
      ''
    ];

    items.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.name}`);
      lines.push(`   Product ID: ${item.productId}`);
      if (item.variantName && item.variantName !== 'Standard') {
        lines.push(`   Variant: ${item.variantName}`);
      }
      lines.push(`   Material: ${item.material}`);

      // Customization entries
      if (item.customization && Object.keys(item.customization).length > 0) {
        for (const [key, val] of Object.entries(item.customization)) {
          if (val && typeof val === 'string' && val.trim().length > 0) {
            lines.push(`   Personalization (${key}): ${val.trim()}`);
          }
        }
      }

      lines.push(`   Quantity: ${item.quantity}`);
      lines.push(`   Listed Unit Price: ₹${item.unitPrice}`);
      lines.push(`   Line Subtotal: ₹${item.lineTotal}`);
      lines.push('');
    });

    lines.push(`Estimated merchandise subtotal: ₹${this.getSubtotal()}`);
    lines.push('Delivery charges: To be confirmed.');
    
    const savedPin = window.GravoraDelivery?.getSavedPin();
    const savedEstimate = window.GravoraDelivery?.getSavedEstimate();

    if (customerDetails) {
      if (customerDetails.name) lines.push(`Customer Name: ${customerDetails.name}`);
      const pinToUse = customerDetails.pin || savedPin;
      if (pinToUse) lines.push(`Delivery PIN: ${pinToUse}`);
      if (customerDetails.city) {
        lines.push(`City/State: ${customerDetails.city}`);
      } else if (savedEstimate && savedEstimate.location) {
        lines.push(`Destination: ${savedEstimate.location}`);
      }
      if (savedEstimate && savedEstimate.headline) {
        lines.push(`Estimated Delivery Timeline: ${savedEstimate.headline} (${savedEstimate.dateDisplay})`);
      }
      if (customerDetails.notes) lines.push(`Order Notes: ${customerDetails.notes}`);
    } else if (savedPin) {
      lines.push(`Delivery PIN: ${savedPin}`);
      if (savedEstimate && savedEstimate.location) {
        lines.push(`Destination: ${savedEstimate.location}`);
        lines.push(`Estimated Delivery Timeline: ${savedEstimate.headline} (${savedEstimate.dateDisplay})`);
      }
    }

    lines.push('');
    lines.push('Please confirm availability, customization feasibility, delivery charges, and final payable amount.');
    
    return lines.join('\n');
  },

  openCheckoutModal: function() {
    const items = this.getItems();
    if (items.length === 0) {
      alert('Your cart is empty. Please add products to request an order.');
      return;
    }
    const previewEl = document.getElementById('coSubtotalPreview');
    if (previewEl) {
      previewEl.textContent = `₹${this.getSubtotal()}`;
    }
    // Auto-populate saved delivery PIN if present
    const savedPin = window.GravoraDelivery?.getSavedPin();
    const pinInput = document.getElementById('co_pin');
    if (pinInput && savedPin && !pinInput.value) {
      pinInput.value = savedPin;
    }
    const savedEstimate = window.GravoraDelivery?.getSavedEstimate();
    const cityInput = document.getElementById('co_city');
    if (cityInput && savedEstimate && savedEstimate.location && !cityInput.value) {
      cityInput.value = savedEstimate.location;
    }
    window.GravoraApp?.openModal('checkoutModal');
  },

  openWhatsAppCheckout: function(customerDetails) {
    const items = this.getItems();
    if (items.length === 0) {
      alert('Your cart is empty. Please add products to request an order.');
      return;
    }

    const message = this.generateWhatsAppMessage(customerDetails);
    const whatsappNum = window.GRAVORA_CONFIG?.whatsappNumber || '917447444973';
    const waUrl = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(message)}`;

    // Open WhatsApp
    const win = window.open(waUrl, '_blank');
    if (!win) {
      window.location.href = waUrl;
    }

    // Do NOT clear cart upon click - state remains prepared per instructions
    window.GravoraApp?.showToast('Order request prepared! Send the WhatsApp message to continue.');
    this.closeDrawer();
    window.GravoraApp?.closeModal('checkoutModal');
  },

  renderDrawer: function() {
    const container = document.getElementById('cartDrawerItems');
    const footer = document.getElementById('cartDrawerFooter');
    if (!container) return;

    const items = this.getItems();
    this.updateBadges();

    if (items.length === 0) {
      container.innerHTML = `
        <div class="drawer-empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
          <h4>Your shopping cart is empty</h4>
          <p>Discover personalized gifts, desk accessories & laser-cut creations.</p>
          <a href="${this.getBasePath()}#shop" class="btn btn-primary btn-sm" onclick="GravoraCart.closeDrawer()">Explore Products</a>
        </div>
      `;
      if (footer) footer.style.display = 'none';
      return;
    }

    if (footer) footer.style.display = 'flex';

    const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23efe8dd'/%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='12' fill='%2371685f'%3EGravora%3C/text%3E%3C/svg%3E";

    container.innerHTML = items.map((item, idx) => `
      <div class="drawer-item">
        <img class="drawer-item-img" src="${this.resolveImage(item.image)}" alt="${item.name}" onerror="this.onerror=null; this.src='${fallbackSvg}';">
        <div class="drawer-item-info">
          <h4><a href="${this.getBasePath()}products/${item.slug}/">${item.name}</a></h4>
          <div class="drawer-item-variant">${item.variantName !== 'Standard' ? item.variantName : item.material}</div>
          ${Object.values(item.customization || {}).filter(v => v).length > 0 ? `
            <div class="drawer-item-custom">Personalized: ${Object.values(item.customization).filter(v => v).join(', ')}</div>
          ` : ''}
          <div class="drawer-item-price">₹${item.lineTotal} <span style="font-size: 0.6875rem; color: var(--gray-brown-muted); font-weight: normal;">(₹${item.unitPrice} each)</span></div>
          <div class="quantity-control" style="margin-top: 6px; transform: scale(0.85); transform-origin: left center;">
            <button class="qty-btn" onclick="GravoraCart.updateQuantity(${idx}, ${item.quantity - 1})" aria-label="Decrease quantity">-</button>
            <input class="qty-input" type="text" value="${item.quantity}" readonly>
            <button class="qty-btn" onclick="GravoraCart.updateQuantity(${idx}, ${item.quantity + 1})" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button class="drawer-item-remove" onclick="GravoraCart.removeItem(${idx})" aria-label="Remove item" title="Remove">✕</button>
      </div>
    `).join('');

    const subtotalEl = document.getElementById('cartDrawerSubtotal');
    if (subtotalEl) {
      subtotalEl.textContent = `₹${this.getSubtotal()}`;
    }
    const previewEl = document.getElementById('coSubtotalPreview');
    if (previewEl) {
      previewEl.textContent = `₹${this.getSubtotal()}`;
    }
  },

  openDrawer: function() {
    if (typeof window.GravoraApp?.closeMobileMenu === 'function') {
      window.GravoraApp.closeMobileMenu();
    }
    window.GravoraWishlist?.closeDrawer();
    const drawer = document.getElementById('cartDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    if (drawer && backdrop) {
      this.renderDrawer();
      drawer.classList.add('active');
      backdrop.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  closeDrawer: function() {
    const drawer = document.getElementById('cartDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    if (drawer && backdrop) {
      drawer.classList.remove('active');
      const mobileNavOpen = document.getElementById('mobileNavDrawer')?.classList.contains('active');
      const wishlistOpen = document.getElementById('wishlistDrawer')?.classList.contains('active');
      if (!mobileNavOpen && !wishlistOpen) {
        backdrop.classList.remove('active');
        document.body.style.overflow = '';
      }
    }
  }
};

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    GravoraCart.updateBadges();
    GravoraCart.renderDrawer();
  });
}
