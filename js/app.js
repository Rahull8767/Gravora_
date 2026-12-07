/**
 * GRAVORA — MASTER APPLICATION CONTROLLER
 * Handles navigation, search, filters, WhatsApp dispatchers, modals, and toasts.
 */

window.GravoraApp = {
  escapeHtml: function(str) {
    if (!str && str !== 0) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  init: function() {
    this.setupSearch();
    this.setupMobileMenu();
    this.setupBackdrop();
    this.setupModals();
    this.setupToasts();
    this.setupYear();
    this.setupKeyboardNav();
  },

  // WhatsApp Single Product Order Dispatcher
  orderProductOnWhatsApp: function(product, variant, customization, quantity, pincode, assembly, options) {
    if (!product) return;

    const qty = Math.min(50, Math.max(1, Math.floor(Number(quantity)) || 1));
    const variantName = variant ? variant.name : 'Standard';
    let unitPrice = 0;
    let estimatedTotal = 0;
    if (window.GravoraConfigurator && typeof window.GravoraConfigurator.calculatePricing === 'function') {
      const pricing = window.GravoraConfigurator.calculatePricing(product, {
        variant,
        assembly,
        options: options || {},
        customization: customization || {},
        quantity: qty
      });
      unitPrice = pricing.unitPrice;
      estimatedTotal = pricing.totalPrice;
    } else {
      const variantOffset = variant ? (variant.priceOffset || 0) : 0;
      unitPrice = (product.price || 0) + variantOffset;
      estimatedTotal = unitPrice * qty;
    }

    const lines = [
      'Hello Gravora!',
      '',
      'I would like to request an order.',
      '',
      `Product: ${product.name}`,
      `Product ID: ${product.id}`,
      `Design / Variant: ${variantName}`,
      `Material: ${product.material}`
    ];

    if (customization && Object.keys(customization).length > 0) {
      for (const [key, val] of Object.entries(customization)) {
        if (val && typeof val === 'string' && val.trim().length > 0) {
          lines.push(`Personalization (${key}): ${val.trim()}`);
        }
      }
    }

    lines.push(`Quantity: ${qty}`);
    lines.push(`Listed unit price: ₹${unitPrice}`);
    lines.push(`Estimated merchandise total: ₹${estimatedTotal}`);

    const activePin = (pincode && pincode.trim().length > 0) ? pincode.trim() : (window.GravoraDelivery?.getSavedPin() || sessionStorage.getItem('gravora_last_pin') || '');
    const savedEstimate = window.GravoraDelivery?.getSavedEstimate();

    if (activePin) {
      lines.push(`Delivery PIN: ${activePin}`);
      if (savedEstimate && savedEstimate.location) {
        lines.push(`Destination: ${savedEstimate.location}`);
        lines.push(`Estimated Delivery Timeline: ${savedEstimate.headline} (${savedEstimate.dateDisplay})`);
      }
    }

    lines.push('');
    lines.push('Please confirm availability, customization details, final price, delivery charges, and estimated delivery date.');

    const message = lines.join('\n');
    this.sendWhatsApp(message);
    this.showToast('Order request prepared — please send the message in WhatsApp to continue.');
  },

  trackEvent: function(eventName, params) {
    try {
      const id = window.GRAVORA_CONFIG?.analyticsId;
      if (!id || typeof window.gtag !== 'function') return;
      window.gtag('event', eventName, params || {});
    } catch (_) {}
  },

  // Single source of truth for all WhatsApp links
  buildWhatsAppLink: function(context, extra) {
    const num = window.GRAVORA_CONFIG?.whatsappNumber || '917447444973';
    const ctx = (context || 'general').toLowerCase();
    const info = extra || {};
    let msg = "Hi GRAVORA! I'd like to know more about your products.";

    if (ctx === 'custom') {
      msg = "Hi GRAVORA! I'm looking for a custom/personalised gift.\nOccasion: ___\nBudget: ___";
    } else if (ctx === 'bulk' || ctx === 'corporate') {
      msg = "Hi GRAVORA! I'd like a bulk quote.\nCompany: ___\nProduct: ___\nQuantity: ___\nNeeded by: ___";
    } else if (ctx === 'product') {
      const pName = info.name || 'your product';
      const vName = info.variant ? ` (${info.variant})` : '';
      const pUrl = info.url || (typeof window !== 'undefined' ? window.location.href : '');
      msg = `Hi GRAVORA! I'm interested in ${pName}${vName}${pUrl ? ` — ${pUrl}` : ''}`;
    } else if (ctx === 'message' && info.message) {
      msg = info.message;
    } else if (typeof context === 'string' && !['general', 'custom', 'bulk', 'corporate', 'product', 'message'].includes(ctx)) {
      msg = context;
    }

    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  },

  // General WhatsApp helper
  sendWhatsApp: function(message) {
    const url = this.buildWhatsAppLink('message', { message: message });
    const win = window.open(url, '_blank', 'noopener');
    if (!win) {
      window.location.href = url;
    }
  },

  openWhatsApp: function(context, extra) {
    this.trackEvent('whatsapp_enquiry_click', { context: context || 'general' });
    const url = this.buildWhatsAppLink(context, extra);
    const win = window.open(url, '_blank', 'noopener');
    if (!win) {
      window.location.href = url;
    }
  },

  openGeneralEnquiry: function(defaultMsg) {
    if (defaultMsg) {
      this.sendWhatsApp(defaultMsg);
    } else {
      this.openWhatsApp('general');
    }
  },

  // Live Header Search Autocomplete
  setupSearch: function() {
    const inputs = document.querySelectorAll('.search-input');
    const dropdowns = document.querySelectorAll('.search-results-dropdown');

    inputs.forEach((input, i) => {
      const dropdown = dropdowns[i] || document.querySelector('.search-results-dropdown');
      if (!dropdown) return;

      const handleSearch = (e) => {
        const query = (e.target.value || '').toLowerCase().trim();
        if (query.length < 2) {
          dropdown.classList.remove('active');
          dropdown.innerHTML = '';
          return;
        }

        const products = (window.GRAVORA_PRODUCTS || []).filter(p => p && p.publishStatus !== 'draft' && p.status !== 'draft');
        const matches = products.filter(p => {
          return (p.name || '').toLowerCase().includes(query) ||
                 (p.category || '').toLowerCase().includes(query) ||
                 (p.material || '').toLowerCase().includes(query) ||
                 (p.tags && p.tags.some(t => t.toLowerCase().includes(query))) ||
                 (p.description || '').toLowerCase().includes(query);
        }).slice(0, 5);

        if (matches.length === 0) {
          const safeQuery = this.escapeHtml(query);
          const customWa = this.buildWhatsAppLink('message', { message: `Hi GRAVORA! I am looking for a custom product: ${query}` });
          dropdown.innerHTML = `
            <div style="padding: 16px; text-align: center; font-size: 0.8125rem; color: var(--gray-brown-muted);">
              No products found matching "<b>${safeQuery}</b>".<br>
              <a href="${this.escapeHtml(customWa)}" target="_blank" rel="noopener" style="color: var(--walnut-deep); font-weight: 600; text-decoration: underline; margin-top: 6px; display: inline-block;">Ask about custom making this on WhatsApp ↗</a>
            </div>
          `;
          dropdown.classList.add('active');
          return;
        }

        const safeQuery = this.escapeHtml(query);
        dropdown.innerHTML = matches.map(p => {
          const priceText = window.GravoraPricing?.getPriceLabel
            ? window.GravoraPricing.getPriceLabel(p)
            : `₹${p.price}`;
          const rawImg = p.images?.[0]?.url || 'assets/hero-multi-material.jpg';
          const imgSrc = this.escapeHtml(
            window.GravoraImages?.thumb
              ? window.GravoraImages.thumb(rawImg, window.GRAVORA_BASE_PATH || '')
              : rawImg
          );
          return `
          <a class="search-result-item" href="${window.GRAVORA_BASE_PATH || ''}products/${encodeURIComponent(p.slug)}/">
            <img class="search-result-thumb" src="${imgSrc}" width="44" height="44" loading="lazy" decoding="async" alt="${this.escapeHtml(p.name)}">
            <div class="search-result-info">
              <div class="search-result-title">${this.escapeHtml(p.name)}</div>
              <div class="search-result-meta">${this.escapeHtml(p.category)} • ${this.escapeHtml(p.material)}</div>
            </div>
            <div class="search-result-price">${this.escapeHtml(priceText)}</div>
          </a>
        `;
        }).join('') + `
          <div style="padding: 10px 16px; background: var(--sand-soft); text-align: center;">
            <a href="${window.GRAVORA_BASE_PATH || ''}products/?q=${encodeURIComponent(query)}" style="font-size: 0.75rem; font-weight: 700; color: var(--walnut-deep);">
              View all results for "${safeQuery}" →
            </a>
          </div>
        `;
        dropdown.classList.add('active');
      };

      input.addEventListener('input', handleSearch);
      input.addEventListener('focus', handleSearch);

      // Submit search form
      const form = input.closest('form');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const q = input.value.trim();
          if (q) {
            window.location.href = `${window.GRAVORA_BASE_PATH || ''}products/?q=${encodeURIComponent(q)}`;
          }
        });
      }
    });

    // Close search dropdown on click outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.header-search') && !e.target.closest('.mobile-search-bar')) {
        dropdowns.forEach(d => d.classList.remove('active'));
      }
    });
  },

  // Share Product Link
  shareProduct: function(title, url) {
    const fullUrl = url || window.location.href;
    if (navigator.share) {
      navigator.share({
        title: title || 'GRAVORA — Crafted to Leave a Mark',
        text: `Check out ${title} on GRAVORA`,
        url: fullUrl
      }).catch(err => {
        if (err.name !== 'AbortError') this.copyToClipboard(fullUrl);
      });
    } else {
      this.copyToClipboard(fullUrl);
    }
  },

  copyToClipboard: function(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        this.showToast('Product link copied to clipboard!');
      }).catch(() => {
        this.legacyCopy(text);
      });
    } else {
      this.legacyCopy(text);
    }
  },

  legacyCopy: function(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    this.showToast('Product link copied to clipboard!');
  },

  // Mobile Navigation Drawer Controller
  _menuDebounceTimer: 0,

  openMobileMenu: function() {
    const menu = document.getElementById('mobileNavDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    const toggle = document.querySelector('.mobile-menu-toggle');
    if (!menu) return;

    // Close any other open drawers or modals first to prevent conflicts
    window.GravoraCart?.closeDrawer();
    window.GravoraWishlist?.closeDrawer();
    this.closeAllModals();

    menu.classList.add('active');
    if (backdrop) backdrop.classList.add('active');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  },

  closeMobileMenu: function() {
    const menu = document.getElementById('mobileNavDrawer');
    const backdrop = document.getElementById('drawerBackdrop');
    const toggle = document.querySelector('.mobile-menu-toggle');
    if (!menu) return;

    menu.classList.remove('active');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');

    // Only remove backdrop and unlock scroll if other drawers are not open
    const cartOpen = document.getElementById('cartDrawer')?.classList.contains('active');
    const wishlistOpen = document.getElementById('wishlistDrawer')?.classList.contains('active');
    const filterOpen = document.getElementById('filtersSidebar')?.classList.contains('active');
    if (!cartOpen && !wishlistOpen && !filterOpen) {
      if (backdrop) backdrop.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  toggleMobileMenu: function() {
    const now = Date.now();
    if (now - this._menuDebounceTimer < 250) return;
    this._menuDebounceTimer = now;

    const menu = document.getElementById('mobileNavDrawer');
    if (menu && menu.classList.contains('active')) {
      this.closeMobileMenu();
    } else {
      this.openMobileMenu();
    }
  },

  setupMobileMenu: function() {
    const toggle = document.querySelector('.mobile-menu-toggle');
    const menu = document.getElementById('mobileNavDrawer');

    if (toggle && !toggle._hasMenuListener) {
      toggle._hasMenuListener = true;
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleMobileMenu();
      });
    }

    // Auto-close drawer when clicking any link inside the navigation drawer
    if (menu) {
      menu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          this.closeMobileMenu();
        });
      });
    }
  },

  // Backdrop click to close drawers
  setupBackdrop: function() {
    const backdrop = document.getElementById('drawerBackdrop');
    if (backdrop && !backdrop._hasBackdropListener) {
      backdrop._hasBackdropListener = true;
      backdrop.addEventListener('click', () => {
        this.closeMobileMenu();
        window.GravoraCart?.closeDrawer();
        window.GravoraWishlist?.closeDrawer();
        document.getElementById('filtersSidebar')?.classList.remove('active');
        this.closeAllModals();
        backdrop.classList.remove('active');
        document.body.style.overflow = '';
      });
    }
  },

  // Toast Notification System
  setupToasts: function() {
    if (!document.querySelector('.toast-container')) {
      const container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('role', 'status');
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
  },

  showToast: function(message, duration = 2800, action = null) {
    const container = document.querySelector('.toast-container') || document.body;
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color: #66bb6a; flex-shrink: 0;">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      <span>${this.escapeHtml(message)}</span>
    `;
    if (action && action.label && typeof action.onClick === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action-btn';
      btn.textContent = action.label;
      btn.addEventListener('click', () => {
        action.onClick();
        toast.remove();
      });
      toast.appendChild(btn);
    }
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  // Modal helpers
  openModal: function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      if (modalId === 'checkoutModal' && window.GravoraCart) {
        const previewEl = document.getElementById('coSubtotalPreview');
        if (previewEl) {
          previewEl.textContent = `₹${window.GravoraCart.getSubtotal()}`;
        }
      }
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  closeModal: function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  closeAllModals: function() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
    document.body.style.overflow = '';
  },

  setupModals: function() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeAllModals();
        }
      });
    });
  },

  // Footer Year
  setupYear: function() {
    document.querySelectorAll('.copyright-year').forEach(el => {
      el.textContent = new Date().getFullYear();
    });
  },

  // Keyboard accessibility
  setupKeyboardNav: function() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeMobileMenu();
        window.GravoraCart?.closeDrawer();
        window.GravoraWishlist?.closeDrawer();
        this.closeAllModals();
        document.querySelectorAll('.image-modal-viewer').forEach(el => el.classList.remove('active'));
        document.getElementById('drawerBackdrop')?.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  GravoraApp.init();
});
