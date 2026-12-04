/**
 * GRAVORA V3 — DYNAMIC CLOUD PRODUCT PAGE RENDERER
 * Renders any product created in the Admin Panel (stored in Supabase catalog_state)
 * when opened via products/?product=<slug> (or redirected from 404.html on GitHub Pages).
 */
(function() {
  'use strict';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveImg(url, basePath) {
    const bp = basePath !== undefined ? basePath : (window.GRAVORA_BASE_PATH || '../');
    if (!url) return `${bp}assets/hero-multi-material.jpg`;
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    return `${bp}${url.replace(/^\/+/, '')}`;
  }

  const state = {
    product: null,
    variant: null,
    assembly: null,
    options: {},
    qty: 1
  };

  function getConfigState() {
    const cust = {};
    document.querySelectorAll('#cloudPdpContainer .custom-field-input').forEach(inp => {
      if (inp.value && inp.value.trim()) {
        cust[inp.dataset.fieldLabel || inp.name] = inp.value.trim();
      }
    });
    return {
      variant: state.variant,
      assembly: state.assembly,
      options: state.options,
      customization: cust,
      quantity: state.qty
    };
  }

  function updatePricing() {
    const p = state.product;
    if (!p) return;
    const cfg = window.GravoraConfigurator;
    const pricing = cfg
      ? cfg.calculatePricing(p, getConfigState())
      : { unitPrice: Number(p.price) || 0, totalPrice: (Number(p.price) || 0) * state.qty };

    const curEl = document.getElementById('pdpCurrentPrice');
    if (curEl) curEl.textContent = `₹${pricing.unitPrice}`;
    const mobEl = document.getElementById('mobileStickyPrice');
    if (mobEl) mobEl.textContent = `₹${pricing.totalPrice}`;

    if (cfg) {
      cfg.renderSummaryBox(p, getConfigState(), 'pdpCreationSummary');
    }
  }

  function renderAssemblyCards() {
    const p = state.product;
    const ac = p?.assemblyConfig;
    const grid = document.getElementById('pdpAssemblyCards');
    const sec = document.getElementById('pdpAssemblySection');
    if (!ac || !ac.enabled || !grid || !sec) return;
    sec.style.display = 'block';

    const diyPrice = Number(ac.diyPrice) || Number(p.price) || 0;
    const assembledPrice = ac.pricingMode === 'independent' && Number(ac.assembledPrice) > 0
      ? Number(ac.assembledPrice)
      : diyPrice + (Number(ac.assembledCharge ?? ac.assemblyCharge) || 0);
    const diyImg = resolveImg(ac.diyImage || p.images?.[0]?.url);
    const asmImg = resolveImg(ac.assembledImage || ac.diyImage || p.images?.[0]?.url);

    let html = '';
    if (ac.enableDiy !== false) {
      const specs = [
        ac.pieces ? `${ac.pieces} pcs` : 'Pre-cut pieces',
        ac.duration || ac.buildTime || '30–45 mins',
        ac.difficulty || 'Easy–Medium',
        ac.glueRequired ? 'Glue required' : (ac.toolsRequired || 'No glue needed')
      ].join(' · ');
      html += `
        <button type="button" class="assembly-card ${state.assembly === 'diy' ? 'active' : ''}" data-assembly="diy" onclick="GravoraCloudPdp.selectAssembly('diy')">
          <div class="assembly-card-top">
            <img src="${diyImg}" alt="Build It Yourself DIY Kit" class="assembly-card-thumb" loading="lazy">
            <div>
              <div class="assembly-card-title">Build It Yourself</div>
              <div class="assembly-card-price">₹${diyPrice}</div>
            </div>
          </div>
          <p class="assembly-card-desc">Enjoy building your own creation with precision-cut wooden pieces and an assembly guide.</p>
          <div class="assembly-card-specs">${escapeHtml(specs)}</div>
        </button>
      `;
    }
    if (ac.enableAssembled !== false) {
      html += `
        <button type="button" class="assembly-card ${state.assembly === 'assembled' ? 'active' : ''}" data-assembly="assembled" onclick="GravoraCloudPdp.selectAssembly('assembled')">
          <div class="assembly-card-top">
            <img src="${asmImg}" alt="Fully Assembled" class="assembly-card-thumb" loading="lazy">
            <div>
              <div class="assembly-card-title">Fully Assembled</div>
              <div class="assembly-card-price">₹${assembledPrice}</div>
            </div>
          </div>
          <p class="assembly-card-desc">Handcrafted and assembled by Gravora, ready to display or gift.</p>
          <div class="assembly-card-specs">Ready-to-display · Protective packaging${ac.extraPrepDays ? ` · +${ac.extraPrepDays}d prep` : ''}</div>
        </button>
      `;
    }
    grid.innerHTML = html;
  }

  function renderOptionGroups() {
    const p = state.product;
    const container = document.getElementById('pdpOptionGroupsContainer');
    if (!container || !p) return;
    const groups = Array.isArray(p.optionGroups) ? p.optionGroups : [];
    if (groups.length === 0) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = groups.map(g => {
      const choices = (g.choices || g.options || []).filter(c => c.available !== false);
      if (choices.length === 0) return '';
      if (g.required && !state.options[g.id]) state.options[g.id] = choices[0].id;
      const gName = g.name || g.label || 'Options';
      return `
        <div class="pdp-section-block" id="pdpOptGroup_${escapeHtml(g.id)}">
          <div class="pdp-block-title"><span>${escapeHtml(gName)}${g.required ? ' *' : ''}</span></div>
          <div class="pdp-variant-chips">
            ${choices.map(c => {
              const isAct = state.options[g.id] === c.id;
              const pTag = c.priceOffset > 0 ? ` (+₹${c.priceOffset})` : '';
              const hex = c.swatchColor || c.colorHex || '';
              const swatch = hex ? `<span class="swatch-dot" style="background: ${escapeHtml(hex)};"></span>` : '';
              return `<button type="button" class="variant-chip swatch-chip ${isAct ? 'active' : ''}" onclick="GravoraCloudPdp.selectOption('${escapeHtml(g.id)}', '${escapeHtml(c.id)}')">${swatch}${escapeHtml(c.label)}${pTag}</button>`;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderCloudPdp(p) {
    state.product = p;
    state.variant = (p.variants && p.variants.length > 0) ? p.variants[0] : null;
    state.assembly = p.assemblyConfig?.enabled ? (p.assemblyConfig.enableDiy !== false ? 'diy' : 'assembled') : null;
    state.options = {};
    state.qty = 1;

    const main = document.querySelector('main.wrap');
    if (!main) return;

    document.title = `${p.name} — GRAVORA`;
    const cfg = window.GravoraConfigurator;
    const bp = window.GRAVORA_BASE_PATH || '../';
    const images = (p.images && p.images.length > 0) ? p.images : [{ url: 'assets/hero-multi-material.jpg', caption: p.name }];
    const primaryUrl = resolveImg(images[0].url, bp);
    const minPrice = cfg ? cfg.getMinPrice(p) : (Number(p.price) || 0);
    const siblings = cfg ? cfg.getFamilySiblings(p) : [];

    const thumbsHtml = images.map((img, i) => `
      <div class="pdp-thumb ${i === 0 ? 'active' : ''}" onclick="GravoraCloudPdp.setMainImage('${escapeHtml(resolveImg(img.url, bp))}', this)">
        <img src="${escapeHtml(resolveImg(img.url, bp))}" alt="${escapeHtml(img.caption || p.name)}" loading="lazy">
      </div>
    `).join('');

    const modelSwitcherHtml = siblings.length > 1 ? `
      <div class="pdp-section-block" id="pdpFamilyModelsBlock">
        <div class="pdp-block-title"><span>Choose Model:</span></div>
        <div class="model-selector-grid">
          ${siblings.map(s => {
            const isCurr = s.id === p.id;
            const sImg = resolveImg(s.images?.[0]?.url, bp);
            const sMin = cfg ? cfg.getMinPrice(s) : (Number(s.price) || 0);
            return `
              <a href="${bp}products/${encodeURIComponent(s.slug)}/" class="model-card ${isCurr ? 'active' : ''}">
                <img src="${escapeHtml(sImg)}" alt="${escapeHtml(s.modelName || s.name)}" class="model-card-img" loading="lazy">
                <div class="model-card-meta">
                  <span class="model-card-name">${escapeHtml(s.modelName || s.name)}</span>
                  <span class="model-card-price">From ₹${sMin}</span>
                </div>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const variantsHtml = (p.variants && p.variants.length > 0) ? `
      <div class="pdp-section-block" id="pdpVariantSection">
        <div class="pdp-block-title">
          <span>Choose Design / Style:</span>
          <span id="selectedVariantLabel" style="color: var(--bronze-gold); font-weight: 700;">${escapeHtml(cfg ? cfg.cleanLabel(state.variant.name) : state.variant.name)}</span>
        </div>
        <div class="pdp-variant-chips">
          ${p.variants.map((v, idx) => {
            const cleanV = cfg ? cfg.cleanLabel(v.name) : v.name;
            const offsetTag = v.priceOffset ? ` (+₹${v.priceOffset})` : '';
            const vImg = resolveImg(v.image || images[0].url, bp);
            return `<button type="button" class="variant-chip ${idx === 0 ? 'active' : ''}" data-variant-id="${escapeHtml(v.id)}" data-variant-name="${escapeHtml(cleanV)}" data-img="${escapeHtml(vImg)}" onclick="GravoraCloudPdp.selectVariant('${escapeHtml(v.id)}', this)">${escapeHtml(cleanV)}${offsetTag}</button>`;
          }).join('')}
        </div>
      </div>
    ` : '';

    const customFields = Array.isArray(p.personalizationFields) ? p.personalizationFields : [];
    const customHtml = (p.isPersonalizable && customFields.length > 0) ? `
      <div class="pdp-section-block">
        <div class="pdp-block-title"><span>Personalization Details</span></div>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${customFields.map(f => `
            <div class="checkout-field" style="margin: 0;">
              <label for="custom_${escapeHtml(f.id)}">${escapeHtml(f.label)}${f.required ? ' *' : ''}</label>
              <input type="text" id="custom_${escapeHtml(f.id)}" name="${escapeHtml(f.id)}" data-field-label="${escapeHtml(f.label)}" class="custom-field-input" placeholder="${escapeHtml(f.placeholder || '')}" ${f.required ? 'required' : ''} oninput="GravoraCloudPdp.onCustomInput()">
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    main.innerHTML = `
      <div id="cloudPdpContainer">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${bp}index.html">Home</a>
          <span>/</span>
          <a href="${bp}products/?category=${encodeURIComponent(p.category || '')}">${escapeHtml(p.category || 'Catalog')}</a>
          <span>/</span>
          <span>${escapeHtml(p.name)}</span>
        </nav>

        <div class="pdp-grid">
          <div class="pdp-gallery">
            <div class="pdp-thumbs">${thumbsHtml}</div>
            <div class="pdp-main-img-wrap">
              <img id="pdpMainImage" src="${escapeHtml(primaryUrl)}" alt="${escapeHtml(p.name)}" onclick="if(window.GravoraApp?.openLightbox) GravoraApp.openLightbox(this.src)">
            </div>
            <p style="grid-column: 1 / -1; font-size: 0.78rem; color: var(--gray-brown-muted); margin-top: 8px; line-height: 1.45;">
              Each piece is handcrafted after you order. Natural wood grain, tone and burn shade vary slightly, so your piece will be unique.
            </p>
          </div>

          <div class="pdp-info-panel">
            <div class="pdp-eyebrow">${escapeHtml(p.category || 'Handcrafted Creation')}</div>
            <h1 class="pdp-title">${escapeHtml(p.name)}</h1>
            <div style="font-size: 0.8125rem; font-weight: 600; color: var(--bronze-gold); margin: 4px 0 6px;">
              Made to order · Ready to dispatch in ${Number(p.manufacturingDays) || 2} working days
            </div>
            <a href="#customerReviewsSection" class="pdp-rating-snippet" data-product-id="${escapeHtml(p.id)}" style="display:none; align-items:center; gap:6px; text-decoration:none; margin-bottom:10px;"></a>

            <div class="pdp-price-block">
              <div style="display:flex; align-items:baseline; gap:10px;">
                <span class="pdp-price-main" id="pdpCurrentPrice">₹${minPrice}</span>
                <span class="pdp-price-note">${escapeHtml(p.status || 'Available to Order')}</span>
              </div>
              <div style="font-size: 0.78rem; color: var(--gray-brown-muted); margin-top: 4px;">Delivery charges calculated separately at checkout based on your PIN code.</div>
            </div>

            <p class="pdp-short-desc">${escapeHtml(p.shortDescription || p.description || '')}</p>

            ${modelSwitcherHtml}
            ${variantsHtml}

            <div class="pdp-section-block" id="pdpAssemblySection" style="display: none;">
              <div class="pdp-block-title"><span>Choose Assembly Type:</span></div>
              <div class="assembly-cards-grid" id="pdpAssemblyCards"></div>
            </div>

            <div id="pdpOptionGroupsContainer"></div>
            ${customHtml}

            <div class="creation-summary-box" id="pdpCreationSummary"></div>

            <div class="pdp-purchase-actions">
              <div class="quantity-control">
                <button type="button" class="qty-btn" onclick="GravoraCloudPdp.stepQty(-1)" aria-label="Decrease quantity">-</button>
                <input type="number" id="pdpQtyInput" class="qty-input" value="1" min="1" max="50" oninput="GravoraCloudPdp.onQtyChange(this.value)">
                <button type="button" class="qty-btn" onclick="GravoraCloudPdp.stepQty(1)" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="btn btn-primary" onclick="GravoraCloudPdp.addToCart()" style="flex: 1;">Add to Cart</button>
              <button type="button" class="btn btn-whatsapp" onclick="GravoraCloudPdp.buyNow()" style="flex: 1;">Buy Now ↗</button>
            </div>

            <div class="pdp-delivery-box" style="margin-top: 16px;">
              <div class="delivery-title">Check Delivery Estimate</div>
              <div class="pin-checker-row">
                <input type="text" id="pdpPinInput" class="pin-input" placeholder="Enter 6-digit PIN" maxlength="6" inputmode="numeric">
                <button type="button" id="pdpPinBtn" class="btn btn-secondary btn-sm">Check</button>
              </div>
              <div id="pdpPinResult" class="pin-result"></div>
            </div>

            <div class="pdp-accordions" style="margin-top: 20px;">
              <details class="pdp-accordion-item" open>
                <summary>Product Details &amp; Craftsmanship</summary>
                <div class="pdp-accordion-body">
                  <p>${escapeHtml(p.description || p.shortDescription || '')}</p>
                  <p style="margin-top:8px;"><strong>Material:</strong> ${escapeHtml(p.material || 'Handcrafted Wood')} · <strong>Dimensions:</strong> ${escapeHtml(p.dimensions || 'Approx. 150×150 mm')}</p>
                </div>
              </details>
            </div>
          </div>
        </div>

        <section id="customerReviewsSection" class="customer-reviews-section" data-product-id="${escapeHtml(p.id)}" style="margin-top: 48px;"></section>
      </div>
    `;

    renderAssemblyCards();
    renderOptionGroups();
    updatePricing();

    if (window.GravoraDelivery) {
      window.GravoraDelivery.attachPinChecker('pdpPinInput', 'pdpPinBtn', 'pdpPinResult', p.status === 'Made to Order' || !!p.isPersonalizable);
    }
    if (window.GravoraReviews) {
      window.GravoraReviews.renderProductReviewsSection(p.id);
    }
  }

  async function initCloudPdp() {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('product');
    if (!slug) return;

    const main = document.querySelector('main.wrap');
    if (main) {
      main.innerHTML = `<div style="padding: 80px 20px; text-align: center; color: var(--gray-brown-muted);">Loading creation details...</div>`;
    }

    const findMatch = (list) => (list || []).find(x => x.slug === slug || x.id.toLowerCase() === slug.toLowerCase());
    let found = findMatch(window.GRAVORA_PRODUCTS);

    if (!found && window.GravoraSupabase?.getClient()) {
      try {
        const { data } = await window.GravoraSupabase.getClient()
          .from('catalog_state')
          .select('products')
          .eq('id', 'main')
          .maybeSingle();
        if (data && Array.isArray(data.products)) {
          window.GRAVORA_PRODUCTS = data.products;
          found = findMatch(data.products);
        }
      } catch (e) {
        console.warn('[Gravora Cloud PDP] Fetch failed:', e);
      }
    }

    if (found) {
      renderCloudPdp(found);
    } else if (main) {
      const bp = window.GRAVORA_BASE_PATH || '../';
      main.innerHTML = `
        <div style="padding: 80px 20px; text-align: center;">
          <h1>Creation Not Found</h1>
          <p style="color: var(--gray-brown-muted); margin: 12px 0 24px;">This creation may have been removed or renamed.</p>
          <a href="${bp}products/" class="btn btn-primary">Explore Full Catalog</a>
        </div>
      `;
    }
  }

  window.GravoraCloudPdp = {
    setMainImage(url, thumbEl) {
      const img = document.getElementById('pdpMainImage');
      if (img) img.src = url;
      document.querySelectorAll('#cloudPdpContainer .pdp-thumb').forEach(t => t.classList.remove('active'));
      if (thumbEl) thumbEl.classList.add('active');
    },
    selectVariant(id, btn) {
      const p = state.product;
      if (!p) return;
      state.variant = (p.variants || []).find(v => v.id === id) || state.variant;
      document.querySelectorAll('#pdpVariantSection .variant-chip').forEach(c => c.classList.remove('active'));
      if (btn) btn.classList.add('active');
      const lbl = document.getElementById('selectedVariantLabel');
      if (lbl && state.variant) lbl.textContent = window.GravoraConfigurator ? window.GravoraConfigurator.cleanLabel(state.variant.name) : state.variant.name;
      if (btn && btn.dataset.img) this.setMainImage(btn.dataset.img);
      updatePricing();
    },
    selectAssembly(mode) {
      state.assembly = mode;
      renderAssemblyCards();
      updatePricing();
    },
    selectOption(groupId, choiceId) {
      state.options[groupId] = choiceId;
      renderOptionGroups();
      updatePricing();
    },
    onCustomInput() {
      updatePricing();
    },
    stepQty(delta) {
      state.qty = Math.min(50, Math.max(1, state.qty + delta));
      const inp = document.getElementById('pdpQtyInput');
      if (inp) inp.value = state.qty;
      updatePricing();
    },
    onQtyChange(val) {
      state.qty = Math.min(50, Math.max(1, parseInt(val, 10) || 1));
      updatePricing();
    },
    addToCart() {
      const s = getConfigState();
      if (window.GravoraConfigurator) {
        const chk = window.GravoraConfigurator.validateState(state.product, s);
        if (!chk.valid) {
          window.GravoraApp?.showToast(chk.message);
          return;
        }
      }
      window.GravoraCart?.addItem(state.product, state.variant, s.customization, state.qty, state.assembly, state.options);
    },
    buyNow() {
      const s = getConfigState();
      if (window.GravoraConfigurator) {
        const chk = window.GravoraConfigurator.validateState(state.product, s);
        if (!chk.valid) {
          window.GravoraApp?.showToast(chk.message);
          return;
        }
      }
      window.GravoraCart?.startBuyNow(state.product, state.variant, s.customization, state.qty, state.assembly, state.options);
    }
  };

  document.addEventListener('DOMContentLoaded', initCloudPdp);
})();
