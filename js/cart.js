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

      // Self-heal image paths only; never silently overwrite saved prices
      if (window.GRAVORA_PRODUCTS && Array.isArray(window.GRAVORA_PRODUCTS)) {
        let modified = false;
        items.forEach(item => {
          const prod = window.GRAVORA_PRODUCTS.find(p => p.id === item.productId || p.slug === item.slug);
          if (prod) {
            let targetImage = (prod.images && prod.images[0]) ? prod.images[0].url : '';
            if (item.variantId && prod.variants) {
              const v = prod.variants.find(x => x.id === item.variantId || x.name === item.variantName);
              if (v && v.image) targetImage = v.image;
            }
            if (item.assembly && prod.assemblyConfig && prod.assemblyConfig[item.assembly] && prod.assemblyConfig[item.assembly].image) {
              targetImage = prod.assemblyConfig[item.assembly].image;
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

  addItem: function(product, variant, customization, quantity, assembly = null, options = {}) {
    if (!product) return;
    const items = this.getItems();
    const qty = Math.min(50, Math.max(1, Math.floor(Number(quantity)) || 1));
    const cfg = window.GravoraConfigurator;

    const cleanVarName = (v) => v ? (cfg ? cfg.cleanLabel(v.name) : v.name) : 'Standard';
    const variantId = variant ? variant.id : 'default';
    const variantName = cleanVarName(variant);
    const activeAssembly = (product.assemblyConfig?.enabled)
      ? (assembly || (product.assemblyConfig.enableDiy !== false ? 'diy' : 'assembled'))
      : null;
    const assemblyLabel = activeAssembly === 'diy'
      ? 'Build It Yourself'
      : (activeAssembly === 'assembled' ? 'Fully Assembled' : '');

    let unitPrice = (Number(product.price) || 0) + (variant ? (Number(variant.priceOffset) || 0) : 0);
    let extraPrepDays = 0;
    if (cfg) {
      const pricing = cfg.calculatePricing(product, {
        variant,
        assembly: activeAssembly,
        options: options || {},
        customization: customization || {},
        quantity: qty
      });
      unitPrice = pricing.unitPrice;
      extraPrepDays = pricing.extraPrepDays || 0;
    }

    const rawImage = (variant && variant.image)
      ? variant.image
      : (activeAssembly === 'diy' && product.assemblyConfig?.diyImage)
        ? product.assemblyConfig.diyImage
        : (activeAssembly === 'assembled' && product.assemblyConfig?.assembledImage)
          ? product.assemblyConfig.assembledImage
          : (product.images && product.images[0] ? product.images[0].url : 'assets/hero-multi-material.jpg');
    const itemImage = rawImage.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');

    const configKey = cfg
      ? cfg.buildConfigSignature(product, { variant, assembly: activeAssembly, options: options || {}, customization: customization || {} })
      : `${product.id}::${variantId}::${activeAssembly || 'standard'}::${JSON.stringify(customization || {})}`;

    const existingIndex = items.findIndex(i => {
      if (i.configKey) return i.configKey === configKey;
      return i.productId === product.id && i.variantId === variantId && (i.assembly || null) === activeAssembly && JSON.stringify(i.customization || {}) === JSON.stringify(customization || {});
    });

    const optionsSummary = [];
    if (cfg && options) {
      const groups = Array.isArray(product.optionGroups) ? product.optionGroups : [];
      groups.forEach(g => {
        const sel = options[g.id];
        if (!sel) return;
        const ids = Array.isArray(sel) ? sel : [sel];
        const labels = ids.map(id => (g.choices || []).find(c => c.id === id)?.label || id);
        if (labels.length > 0) optionsSummary.push(`${g.name}: ${labels.join(', ')}`);
      });
    }

    if (existingIndex > -1) {
      items[existingIndex].quantity = Math.min(50, items[existingIndex].quantity + qty);
      items[existingIndex].unitPrice = unitPrice;
      items[existingIndex].lineTotal = items[existingIndex].quantity * unitPrice;
    } else {
      items.push({
        configKey: configKey,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        modelName: product.modelName || product.name,
        category: product.category,
        material: product.material,
        variantId: variantId,
        variantName: variantName,
        assembly: activeAssembly,
        assemblyLabel: assemblyLabel,
        options: options || {},
        optionsSummary: optionsSummary,
        customization: customization || {},
        unitPrice: unitPrice,
        quantity: qty,
        lineTotal: unitPrice * qty,
        extraPrepDays: extraPrepDays,
        image: itemImage,
        isConcept: false
      });
    }

    this.saveItems(items);
    this.renderDrawer();

    // Briefly animate cart badge without opening the drawer
    document.querySelectorAll('.cart-count-badge').forEach(b => {
      b.classList.remove('bump');
      void b.offsetWidth;
      b.classList.add('bump');
    });

    window.GravoraApp?.showToast('Added to your cart', 2800, {
      label: 'View Cart',
      onClick: () => window.GravoraCart?.openDrawer()
    });
  },

  addFromCard: function(product) {
    if (!product) return;
    const cfg = window.GravoraConfigurator;
    if (cfg && cfg.isComplexConfigurable(product)) {
      window.location.href = `${this.getBasePath()}products/${product.slug}/`;
      return;
    }

    const hasMultipleVariants = Array.isArray(product.variants) && product.variants.length > 1;
    const hasRequiredCustom = Array.isArray(product.personalizationFields) && product.personalizationFields.some(f => f.required);
    const hasOptionGroups = Array.isArray(product.optionGroups) && product.optionGroups.length > 0;

    if (!hasMultipleVariants && !hasRequiredCustom && !hasOptionGroups) {
      const defaultVariant = (product.variants && product.variants.length > 0) ? product.variants[0] : null;
      this.addItem(product, defaultVariant, {}, 1);
      return;
    }

    this.openQuickOptionModal(product);
  },

  generateOrderRef: function() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    return `GRV-ORD-${y}${m}${d}-${rand}`;
  },

  orderDirectProductOnWhatsApp: function(product, state) {
    if (!product) return;
    const cfg = window.GravoraConfigurator;
    const qty = Math.min(50, Math.max(1, Math.floor(Number(state?.quantity)) || 1));
    const pricing = cfg
      ? cfg.calculatePricing(product, state)
      : { unitPrice: (Number(product.price) || 0) + (Number(state?.variant?.priceOffset) || 0), totalPrice: ((Number(product.price) || 0) + (Number(state?.variant?.priceOffset) || 0)) * qty };

    const orderRef = this.generateOrderRef();
    const modelLabel = product.modelName || product.name;
    const variantLabel = state?.variant ? (cfg ? cfg.cleanLabel(state.variant.name) : state.variant.name) : 'Standard';
    const optionParts = [];
    if (product.assemblyConfig?.enabled && state?.assembly) {
      optionParts.push(state.assembly === 'diy' ? 'DIY Kit' : 'Fully Assembled');
    }
    if (cfg && typeof cfg.formatSummaryRows === 'function') {
      cfg.formatSummaryRows(product, state).forEach(r => {
        if (!['Model', 'Design', 'Assembly'].includes(r.label)) {
          optionParts.push(`${r.label}: ${r.value}`);
        }
      });
    }
    const custEntries = Object.entries(state?.customization || {})
      .filter(([, v]) => v && String(v).trim())
      .map(([k, v]) => `${k}: ${String(v).trim()}`);

    const siteUrl = window.GRAVORA_CONFIG?.siteUrl || 'https://rahull8767.github.io/Gravora_';
    const productUrl = `${siteUrl}/products/${product.slug}/`;

    const lines = [
      "Hi GRAVORA! I'd like to order:",
      `🛍️ ${product.name}`,
      `• Model: ${modelLabel} • Design/Variant: ${variantLabel}${optionParts.length ? ` • Option: ${optionParts.join(', ')}` : ''}`
    ];
    if (custEntries.length > 0) {
      lines.push(`• Personalisation: ${custEntries.join(', ')}`);
    }
    lines.push(`• Quantity: ${qty}`);
    lines.push(`• Price: ₹${pricing.unitPrice} × ${qty} = ₹${pricing.totalPrice} (+ shipping)`);
    lines.push(`🔗 ${productUrl}`);
    lines.push(`Ref: ${orderRef}`);

    const message = lines.join('\n');

    try {
      const sb = window.GravoraSupabase?.getClient();
      if (sb) {
        sb.from('order_requests').insert({
          order_ref: orderRef,
          customer_name: 'Direct WhatsApp Enquiry',
          items: [{ productId: product.id, name: product.name, slug: product.slug, variantName: variantLabel, quantity: qty, unitPrice: pricing.unitPrice }],
          estimated_subtotal: pricing.totalPrice,
          status: 'Requested'
        }).then(() => {}, () => {});
      }
    } catch (_) {}

    window.GravoraApp?.trackEvent?.('whatsapp_order_click', { order_ref: orderRef, value: pricing.totalPrice });
    if (window.GravoraApp?.sendWhatsApp) {
      window.GravoraApp.sendWhatsApp(message);
    } else {
      const num = window.GRAVORA_CONFIG?.whatsappNumber || '917447444973';
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    }
    window.GravoraApp?.showToast('Opening WhatsApp with your order details...');
  },

  orderDirectFromCart: function() {
    const items = this.getItems();
    if (items.length === 0) {
      window.GravoraApp?.showToast('Your cart is empty.');
      return;
    }
    const orderRef = this.generateOrderRef();
    const lines = ["Hi GRAVORA! I'd like to order:", ''];
    items.forEach((item, idx) => {
      const optList = [];
      if (item.assemblyLabel) optList.push(item.assemblyLabel);
      if (Array.isArray(item.optionsSummary)) optList.push(...item.optionsSummary);
      const custEntries = Object.entries(item.customization || {})
        .filter(([, v]) => v && String(v).trim())
        .map(([k, v]) => `${k}: ${String(v).trim()}`);
      lines.push(`${idx + 1}. 🛍️ ${item.name}`);
      lines.push(`   • Variant: ${item.variantName || 'Standard'}${optList.length ? ` • Option: ${optList.join(', ')}` : ''}`);
      if (custEntries.length > 0) lines.push(`   • Personalisation: ${custEntries.join(', ')}`);
      lines.push(`   • Price: ₹${item.unitPrice} × ${item.quantity} = ₹${item.lineTotal}`);
    });
    const subtotal = this.getSubtotal();
    lines.push('');
    lines.push(`Estimated Subtotal: ₹${subtotal} (+ shipping, to be confirmed)`);
    lines.push(`Ref: ${orderRef}`);

    const message = lines.join('\n');
    try {
      const sb = window.GravoraSupabase?.getClient();
      if (sb) {
        sb.from('order_requests').insert({
          order_ref: orderRef,
          customer_name: 'Direct Cart WhatsApp Order',
          items: items,
          estimated_subtotal: subtotal,
          status: 'Requested'
        }).then(() => {}, () => {});
      }
    } catch (_) {}

    window.GravoraApp?.trackEvent?.('whatsapp_order_click', { order_ref: orderRef, value: subtotal });
    if (window.GravoraApp?.sendWhatsApp) {
      window.GravoraApp.sendWhatsApp(message);
    } else {
      const num = window.GRAVORA_CONFIG?.whatsappNumber || '917447444973';
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    }
    this.closeDrawer();
  },

  startBuyNow: function(product, variant, customization, quantity, assembly = null, options = {}, pin = '') {
    if (!product) return;
    const cfg = window.GravoraConfigurator;
    const qty = Math.min(50, Math.max(1, Math.floor(Number(quantity)) || 1));
    const activeAssembly = (product.assemblyConfig?.enabled)
      ? (assembly || (product.assemblyConfig.enableDiy !== false ? 'diy' : 'assembled'))
      : null;
    const assemblyLabel = activeAssembly === 'diy'
      ? 'Build It Yourself'
      : (activeAssembly === 'assembled' ? 'Fully Assembled' : '');
    const pricing = cfg
      ? cfg.calculatePricing(product, { variant, assembly: activeAssembly, options: options || {}, customization: customization || {}, quantity: qty })
      : { unitPrice: (Number(product.price) || 0) + (variant ? (Number(variant.priceOffset) || 0) : 0), totalPrice: 0, extraPrepDays: 0 };

    const rawImage = (variant && variant.image)
      ? variant.image
      : (product.images && product.images[0] ? product.images[0].url : 'assets/hero-multi-material.jpg');
    const itemImage = rawImage.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');

    const optionsSummary = [];
    if (cfg && options) {
      (product.optionGroups || []).forEach(g => {
        const sel = options[g.id];
        if (!sel) return;
        const ids = Array.isArray(sel) ? sel : [sel];
        const labels = ids.map(id => (g.choices || []).find(c => c.id === id)?.label || id);
        if (labels.length > 0) optionsSummary.push(`${g.name}: ${labels.join(', ')}`);
      });
    }

    const buyNowItem = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      modelName: product.modelName || product.name,
      category: product.category,
      material: product.material,
      variantId: variant ? variant.id : 'default',
      variantName: variant ? (cfg ? cfg.cleanLabel(variant.name) : variant.name) : 'Standard',
      assembly: activeAssembly,
      assemblyLabel: assemblyLabel,
      options: options || {},
      optionsSummary: optionsSummary,
      customization: customization || {},
      unitPrice: pricing.unitPrice,
      quantity: qty,
      lineTotal: pricing.unitPrice * qty,
      extraPrepDays: pricing.extraPrepDays || 0,
      image: itemImage
    };

    try {
      sessionStorage.setItem('gravora_buy_now_item', JSON.stringify(buyNowItem));
      if (pin) sessionStorage.setItem('gravora_last_pin', pin);
    } catch (e) {}

    window.location.href = `${this.getBasePath()}checkout.html?mode=buynow`;
  },

  proceedToCheckout: function() {
    const items = this.getItems();
    if (items.length === 0) {
      alert('Your cart is empty. Please add products to proceed to checkout.');
      return;
    }
    const audit = this.getPriceAudit();
    if (audit.hasUnavailable) {
      window.GravoraApp?.showToast('Please remove unavailable items before proceeding to checkout.');
      this.renderDrawer();
      return;
    }
    if (audit.hasChanges) {
      window.GravoraApp?.showToast('Please confirm the updated cart prices before proceeding to checkout.');
      this.renderDrawer();
      return;
    }
    this.closeDrawer();
    window.GravoraApp?.navigate ? window.GravoraApp.navigate(`${this.getBasePath()}checkout.html?mode=cart`) : (window.location.href = `${this.getBasePath()}checkout.html?mode=cart`);
  },

  editCartItemOptions: function(index) {
    const items = this.getItems();
    const item = items[index];
    if (!item) return;
    const prod = (window.GRAVORA_PRODUCTS || []).find(p => p.id === item.productId || p.slug === item.slug);
    if (!prod) return;
    const cfg = window.GravoraConfigurator;
    if (cfg && cfg.isComplexConfigurable(prod)) {
      this.closeDrawer();
      window.location.href = `${this.getBasePath()}products/${prod.slug}/`;
      return;
    }
    this.openQuickOptionModal(prod, index, item);
  },

  openQuickOptionModal: function(product, editIndex = -1, existingItem = null) {
    let modal = document.getElementById('quickCartOptionModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'quickCartOptionModal';
      modal.className = 'modal-overlay';
      modal.addEventListener('click', (e) => {
        if (e.target === modal) window.GravoraApp?.closeModal('quickCartOptionModal');
      });
      document.body.appendChild(modal);
    }

    const basePath = this.getBasePath();
    const cfg = window.GravoraConfigurator;
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const customFields = Array.isArray(product.personalizationFields) ? product.personalizationFields.filter(f => f.type !== 'info') : [];
    const escape = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const isEditing = editIndex >= 0 && existingItem;

    modal.innerHTML = `
      <div class="modal-box" style="max-width: 460px;">
        <div class="modal-head">
          <h3 class="modal-title" style="font-size: 1.2rem;">${isEditing ? 'Edit Options' : 'Select Options'}</h3>
          <button type="button" class="modal-close-btn" onclick="GravoraApp.closeModal('quickCartOptionModal')">✕</button>
        </div>
        <div style="font-size: 0.9375rem; font-weight: 600; color: var(--charcoal-ink); margin-bottom: 12px;">${escape(product.name)}</div>
        <form id="quickCartOptionForm">
          ${variants.length > 1 ? `
            <div class="checkout-field" style="margin-bottom: 14px;">
              <label for="qo_variant">Design / Variant *</label>
              <select id="qo_variant" name="variantId">
                ${variants.map(v => {
                  const vLabel = cfg ? cfg.cleanLabel(v.name) : v.name;
                  const sel = existingItem && existingItem.variantId === v.id ? 'selected' : '';
                  return `<option value="${escape(v.id)}" ${sel}>${escape(vLabel)} — ₹${(product.price || 0) + (v.priceOffset || 0)}</option>`;
                }).join('')}
              </select>
            </div>
          ` : ''}
          ${customFields.map(f => {
            const fieldKey = f.id || f.name;
            const prevVal = existingItem?.customization?.[fieldKey] || '';
            return `
            <div class="checkout-field" style="margin-bottom: 12px;">
              <label for="qo_cf_${escape(fieldKey)}">${escape(f.label)}${f.required ? ' *' : ''}</label>
              <input id="qo_cf_${escape(fieldKey)}" name="cf_${escape(fieldKey)}" type="text" value="${escape(prevVal)}" placeholder="${escape(f.placeholder || '')}" ${f.maxLength ? `maxlength="${f.maxLength}"` : ''} ${f.required ? 'required' : ''}>
            </div>
          `;
          }).join('')}
          <div style="display: flex; gap: 10px; margin-top: 16px;">
            <button type="submit" class="btn btn-primary" style="flex: 1;">${isEditing ? 'Update Cart Item' : 'Add to Cart'}</button>
            <a href="${basePath}products/${escape(product.slug)}/" class="btn btn-ghost">Full Details →</a>
          </div>
        </form>
      </div>
    `;

    const form = document.getElementById('quickCartOptionForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const selectedVarId = fd.get('variantId');
        const chosenVariant = variants.find(v => v.id === selectedVarId) || variants[0] || null;
        const customization = {};
        customFields.forEach(f => {
          const fieldKey = f.id || f.name;
          const val = (fd.get('cf_' + fieldKey) || '').toString().trim();
          if (val) customization[fieldKey] = val;
        });
        window.GravoraApp?.closeModal('quickCartOptionModal');
        if (isEditing) {
          const prevQty = existingItem.quantity || 1;
          const items = this.getItems();
          items.splice(editIndex, 1);
          this.saveItems(items);
          this.addItem(product, chosenVariant, customization, prevQty, existingItem.assembly, existingItem.options);
        } else {
          this.addItem(product, chosenVariant, customization, 1);
        }
      });
    }

    window.GravoraApp?.openModal('quickCartOptionModal');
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
    this.proceedToCheckout();
  },

  openWhatsAppCheckout: function(customerDetails) {
    const items = this.getItems();
    if (items.length === 0) {
      alert('Your cart is empty. Please add products to request an order.');
      return;
    }

    const name = (customerDetails?.name || '').trim();
    const pin = (customerDetails?.pin || '').trim();
    const city = (customerDetails?.city || '').trim();

    if (!name) {
      window.GravoraApp?.showToast('Please enter your name to continue.');
      document.getElementById('co_name')?.focus();
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      window.GravoraApp?.showToast('Please enter a valid 6-digit Indian delivery PIN code.');
      document.getElementById('co_pin')?.focus();
      return;
    }
    if (!city) {
      window.GravoraApp?.showToast('Please enter your city and state to continue.');
      document.getElementById('co_city')?.focus();
      return;
    }

    const message = this.generateWhatsAppMessage({
      name: name,
      pin: pin,
      city: city,
      notes: (customerDetails?.notes || '').trim()
    });
    const waUrl = window.GravoraApp?.buildWhatsAppLink
      ? window.GravoraApp.buildWhatsAppLink('message', { message })
      : `https://wa.me/${window.GRAVORA_CONFIG?.whatsappNumber || '917447444973'}?text=${encodeURIComponent(message)}`;

    // Open WhatsApp
    const win = window.open(waUrl, '_blank', 'noopener');
    if (!win) {
      window.location.href = waUrl;
    }

    // Do NOT clear cart upon click - state remains prepared per instructions
    window.GravoraApp?.showToast('Order request prepared! Send the WhatsApp message to continue.');
    this.closeDrawer();
    window.GravoraApp?.closeModal('checkoutModal');
  },

  getPriceAudit: function() {
    const items = this.getItems();
    const catalog = Array.isArray(window.GRAVORA_PRODUCTS) ? window.GRAVORA_PRODUCTS : [];
    const cfg = window.GravoraConfigurator;
    const entries = [];
    let savedSubtotal = 0;
    let authoritativeSubtotal = 0;
    let hasChanges = false;
    let hasUnavailable = false;

    items.forEach((item, idx) => {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const savedUnit = Number(item.unitPrice) || 0;
      const savedLine = Number(item.lineTotal) || (savedUnit * qty);
      savedSubtotal += savedLine;

      const liveProd = catalog.find(p => p.id === item.productId || p.slug === item.slug);
      if (catalog.length > 0 && !liveProd) {
        hasUnavailable = true;
        authoritativeSubtotal += savedLine;
        entries.push({ idx, status: 'unavailable', changed: false, savedUnit, currentUnit: savedUnit, savedLine, currentLine: savedLine });
        return;
      }

      if (liveProd) {
        const liveVar = (liveProd.variants || []).find(v => v.id === item.variantId || v.name === item.variantName) || liveProd.variants?.[0] || null;
        let currentUnit = savedUnit;
        let currentLine = savedLine;

        if (cfg && typeof cfg.calculatePricing === 'function') {
          const pricing = cfg.calculatePricing(liveProd, {
            variant: liveVar,
            assembly: item.assembly,
            options: item.options || {},
            customization: item.customization || {},
            quantity: qty
          });
          currentUnit = pricing.unitPrice;
          currentLine = pricing.lineTotal;
        } else {
          currentUnit = (liveProd.price || 0) + (liveVar?.priceOffset || 0);
          currentLine = currentUnit * qty;
        }

        const changed = currentUnit !== savedUnit || currentLine !== savedLine;
        if (changed) hasChanges = true;
        authoritativeSubtotal += currentLine;
        entries.push({ idx, status: changed ? 'changed' : 'ok', changed, savedUnit, currentUnit, savedLine, currentLine });
        return;
      }

      authoritativeSubtotal += savedLine;
      entries.push({ idx, status: 'ok', changed: false, savedUnit, currentUnit: savedUnit, savedLine, currentLine: savedLine });
    });

    return { entries, hasChanges, hasUnavailable, savedSubtotal, authoritativeSubtotal };
  },

  confirmUpdatedPrices: function() {
    const items = this.getItems();
    const audit = this.getPriceAudit();
    if (!audit.hasChanges) return false;

    audit.entries.forEach((entry) => {
      if (entry.changed && items[entry.idx]) {
        const qty = Math.max(1, Number(items[entry.idx].quantity) || 1);
        items[entry.idx].unitPrice = entry.currentUnit;
        items[entry.idx].lineTotal = entry.currentUnit * qty;
      }
    });

    this.saveItems(items);
    this.renderDrawer();
    window.GravoraApp?.showToast('Cart prices updated to current catalog pricing.');
    return true;
  },

  renderDrawer: function() {
    const container = document.getElementById('cartDrawerItems');
    const footer = document.getElementById('cartDrawerFooter');
    if (!container) return;

    const items = this.getItems();
    this.updateBadges();

    const proceedBtn = document.getElementById('cartProceedCheckoutBtn');
    const continueBtn = document.getElementById('cartContinueOrderBtn');
    const directBtn = document.getElementById('cartDirectWaBtn');

    if (items.length === 0) {
      if (proceedBtn) proceedBtn.disabled = true;
      if (continueBtn) continueBtn.disabled = true;
      if (directBtn) directBtn.disabled = true;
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

    const audit = this.getPriceAudit();
    const blocked = audit.hasChanges || audit.hasUnavailable;
    if (proceedBtn) proceedBtn.disabled = blocked;
    if (continueBtn) continueBtn.disabled = blocked;
    if (directBtn) directBtn.disabled = blocked;
    if (footer) footer.style.display = 'flex';

    const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23efe8dd'/%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='12' fill='%2371685f'%3EGravora%3C/text%3E%3C/svg%3E";

    let auditBannerHtml = '';
    if (audit.hasChanges || audit.hasUnavailable) {
      auditBannerHtml = `
        <div class="drawer-price-audit-banner" style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 10px; padding: 12px; margin-bottom: 12px; font-size: 0.8125rem; color: #78350f;">
          ${audit.hasChanges ? `
            <div style="font-weight: 700; margin-bottom: 4px;">Catalog prices have changed</div>
            <div style="margin-bottom: 8px;">Saved subtotal: <strong>₹${audit.savedSubtotal}</strong> → Current subtotal: <strong>₹${audit.authoritativeSubtotal}</strong>. Confirm updated prices to proceed to checkout.</div>
            <button type="button" id="cartConfirmPricesBtn" class="btn btn-primary btn-sm" onclick="GravoraCart.confirmUpdatedPrices()">Confirm Updated Prices</button>
          ` : ''}
          ${audit.hasUnavailable ? `<div style="margin-top: ${audit.hasChanges ? '8px' : '0'}; font-weight: 600; color: #b91c1c;">Some items in your cart are no longer available. Please remove them to continue.</div>` : ''}
        </div>
      `;
    }

    container.innerHTML = auditBannerHtml + items.map((item, idx) => {
      const customEntries = Object.values(item.customization || {}).filter(v => v);
      const entry = audit.entries[idx] || { status: 'ok', changed: false, savedUnit: item.unitPrice, currentUnit: item.unitPrice };
      let priceNotice = '';
      if (entry.changed) {
        priceNotice = `<div style="font-size: 0.75rem; color: #b45309; font-weight: 700; margin-top: 3px;">Price updated: Saved ₹${entry.savedUnit} → Current ₹${entry.currentUnit}</div>`;
      } else if (entry.status === 'unavailable') {
        priceNotice = `<div style="font-size: 0.75rem; color: #dc2626; font-weight: 700; margin-top: 3px;">Configuration no longer available</div>`;
      }

      return `
      <div class="drawer-item">
        <img class="drawer-item-img" src="${this.resolveImage(item.image)}" alt="${item.name}" onerror="this.onerror=null; this.src='${fallbackSvg}';">
        <div class="drawer-item-info">
          <h4><a href="${this.getBasePath()}products/${item.slug}/">${item.name}</a></h4>
          <div class="drawer-item-variant">
            ${item.assemblyLabel ? `<b>${item.assemblyLabel}</b> · ` : ''}${item.variantName !== 'Standard' ? item.variantName : item.material}
          </div>
          ${Array.isArray(item.optionsSummary) && item.optionsSummary.length > 0 ? `<div class="drawer-item-custom">${item.optionsSummary.join(' · ')}</div>` : ''}
          ${customEntries.length > 0 ? `<div class="drawer-item-custom">Personalized: ${customEntries.join(', ')}</div>` : ''}
          ${priceNotice}
          <div class="drawer-item-price">₹${item.lineTotal} <span style="font-size: 0.6875rem; color: var(--gray-brown-muted); font-weight: normal;">(₹${item.unitPrice} each)</span></div>
          <div style="display: flex; align-items: center; gap: 10px; margin-top: 6px; flex-wrap: wrap;">
            <div class="quantity-control" style="transform: scale(0.85); transform-origin: left center;">
              <button class="qty-btn" onclick="GravoraCart.updateQuantity(${idx}, ${item.quantity - 1})" aria-label="Decrease quantity">-</button>
              <input class="qty-input" type="text" value="${item.quantity}" readonly>
              <button class="qty-btn" onclick="GravoraCart.updateQuantity(${idx}, ${item.quantity + 1})" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" onclick="GravoraCart.editCartItemOptions(${idx})" style="background: none; border: none; color: var(--bronze-gold); font-size: 0.75rem; font-weight: 700; cursor: pointer; padding: 0;">Edit Options</button>
          </div>
        </div>
        <button class="drawer-item-remove" onclick="GravoraCart.removeItem(${idx})" aria-label="Remove item" title="Remove">✕</button>
      </div>
    `;
    }).join('');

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
