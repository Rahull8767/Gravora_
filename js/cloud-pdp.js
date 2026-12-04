/**
 * GRAVORA V3 — FULL-PARITY DYNAMIC CLOUD PRODUCT PAGE RENDERER (Phase 0.2)
 * Uses GravoraProductSchema.normalizeProduct() so admin-created products render
 * section-for-section identically to static PDPs (gallery, variants, DIY/Assembled,
 * option groups, engraving preview, Order on WhatsApp, specs, accordions, related, reviews, sticky bar).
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
    document.querySelectorAll('#cloudPdpContainer .custom-input').forEach(inp => {
      if (inp.value && inp.value.trim()) {
        cust[inp.dataset.fieldLabel || inp.name] = inp.value.trim();
      }
    });
    const fontSel = document.getElementById('pdpEngravingFont');
    if (fontSel && Object.keys(cust).length > 0) {
      cust['Engraving Font'] = fontSel.options[fontSel.selectedIndex]?.text || 'Classic Serif';
    }
    return {
      variant: state.variant,
      assembly: state.assembly,
      options: state.options,
      customization: cust,
      quantity: state.qty
    };
  }

  function validatePersonalization() {
    document.querySelectorAll('#cloudPdpContainer .pdp-field-error').forEach(el => el.remove());
    const requiredInputs = document.querySelectorAll('#cloudPdpContainer .custom-input[required]');
    for (const inp of requiredInputs) {
      if (!inp.value || !inp.value.trim()) {
        inp.style.borderColor = '#dc2626';
        const labelEl = inp.closest('.custom-field')?.querySelector('label');
        const labelText = labelEl ? labelEl.textContent.replace('*', '').trim() : 'required personalisation';
        const err = document.createElement('div');
        err.className = 'pdp-field-error';
        err.setAttribute('role', 'alert');
        err.style.cssText = 'color:#dc2626;font-size:0.8125rem;font-weight:600;margin-top:4px;';
        err.textContent = `Please fill in "${labelText}" to continue.`;
        inp.parentElement?.appendChild(err);
        inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        inp.focus();
        window.GravoraApp?.showToast(err.textContent);
        const clearErr = () => { inp.style.borderColor = ''; err.remove(); inp.removeEventListener('input', clearErr); };
        inp.addEventListener('input', clearErr);
        return false;
      }
    }
    return true;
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

  function renderHowItWorks() {
    const p = state.product;
    const ac = p?.assemblyConfig;
    const block = document.getElementById('pdpHowItWorksBlock');
    const acc = document.getElementById('pdpAssemblyAccordion');
    const accBody = document.getElementById('pdpAssemblyAccordionBody');
    const includedBody = document.getElementById('pdpWhatsIncludedBody');
    if (!ac || !ac.enabled || !block) return;
    block.style.display = 'block';
    if (state.assembly === 'diy') {
      const piecesTxt = ac.pieces ? `${ac.pieces} precision-cut pieces` : 'Precision laser-cut pieces';
      const durTxt = ac.duration || ac.buildTime || '30–45 mins';
      const diffTxt = ac.difficulty || 'Easy–Medium';
      const toolsTxt = ac.glueRequired ? 'Wood glue recommended' : (ac.toolsRequired || 'Snap-fit interlocking slots — no tools required');
      block.innerHTML = `
        <div class="diy-how-it-works">
          <h3 style="font-size: 1.1rem; margin: 0;">DIY Kit Details &amp; Assembly Experience</h3>
          <p style="font-size: 0.85rem; color: var(--gray-brown-muted); margin-top: 6px;">
            <strong>Components:</strong> ${escapeHtml(piecesTxt)} · <strong>Build Time:</strong> ${escapeHtml(durTxt)} · <strong>Difficulty:</strong> ${escapeHtml(diffTxt)} · <strong>Tools:</strong> ${escapeHtml(toolsTxt)}
          </p>
          <div class="diy-steps-grid">
            <div class="diy-step-card"><div class="diy-step-num">Step 1</div><div class="diy-step-title">Unpack numbered sheets</div></div>
            <div class="diy-step-card"><div class="diy-step-num">Step 2</div><div class="diy-step-title">Follow the assembly guide</div></div>
            <div class="diy-step-card"><div class="diy-step-num">Step 3</div><div class="diy-step-title">Slot &amp; interlock pieces</div></div>
            <div class="diy-step-card"><div class="diy-step-num">Step 4</div><div class="diy-step-title">Display your creation</div></div>
          </div>
        </div>
      `;
      if (includedBody) {
        includedBody.innerHTML = `<p>Flat-pack <strong>${escapeHtml(p.name)}</strong> laser-cut wooden sheets (${escapeHtml(piecesTxt)}), printed assembly instructions, and care card.</p>`;
      }
      if (acc && accBody) {
        acc.style.display = 'block';
        accBody.innerHTML = `
          <p><strong>Components:</strong> ${escapeHtml(piecesTxt)} · <strong>Estimated Time:</strong> ${escapeHtml(durTxt)} · <strong>Difficulty:</strong> ${escapeHtml(diffTxt)}</p>
          <p style="margin-top: 6px;"><strong>Tools / Glue:</strong> ${escapeHtml(toolsTxt)}</p>
          ${ac.tutorialUrl ? `<p style="margin-top: 6px;"><a href="${escapeHtml(ac.tutorialUrl)}" target="_blank" rel="noopener" style="color: var(--bronze-gold); font-weight: 700;">View Assembly Guide ↗</a></p>` : ''}
        `;
      }
    } else {
      const prepTxt = ac.extraPrepDays ? `Requires +${ac.extraPrepDays} additional working day(s) for workshop assembly &amp; curing.` : 'Hand-assembled in our workshop before dispatch.';
      block.innerHTML = `
        <div class="diy-how-it-works">
          <h3 style="font-size: 1.1rem; margin: 0;">Fully Assembled — Ready to Display</h3>
          <p style="font-size: 0.875rem; color: var(--gray-brown-muted); margin-top: 6px;">Handcrafted, assembled, sanded, and inspected by Gravora. Arrives in protective cushioned packaging, ready to gift or display immediately. ${escapeHtml(prepTxt)}</p>
        </div>
      `;
      if (includedBody) {
        includedBody.innerHTML = `<p>Fully assembled &amp; finished <strong>${escapeHtml(p.name)}</strong>, protective cushioned gift packaging, and care card.</p>`;
      }
      if (acc) acc.style.display = 'none';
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
    const defaultProdImg = p.images?.[0]?.url || 'assets/hero-multi-material.jpg';
    const hasDistinctDiyImg = Boolean(ac.diyImage && ac.diyImage !== ac.assembledImage && ac.diyImage !== defaultProdImg);
    const diyImg = hasDistinctDiyImg ? resolveImg(ac.diyImage) : '';
    const asmImg = resolveImg(ac.assembledImage || defaultProdImg);

    let html = '';
    if (ac.enableDiy !== false) {
      const diyThumbHtml = hasDistinctDiyImg
        ? `<img src="${diyImg}" alt="Build It Yourself DIY Kit" class="assembly-card-thumb" loading="lazy">`
        : `<div class="assembly-card-diy-placeholder" title="Flat-pack DIY wooden kit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg></div>`;
      html += `
        <button type="button" class="assembly-card ${state.assembly === 'diy' ? 'active' : ''}" data-assembly="diy" onclick="GravoraCloudPdp.selectAssembly('diy')">
          <div class="assembly-card-top">
            ${diyThumbHtml}
            <div>
              <div class="assembly-card-title">Build It Yourself</div>
              <div class="assembly-card-price">₹${diyPrice}</div>
            </div>
            <span class="assembly-card-check" aria-hidden="true">✓</span>
          </div>
          <p class="assembly-card-desc">Flat-pack laser-cut kit with step-by-step guide.</p>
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
            <span class="assembly-card-check" aria-hidden="true">✓</span>
          </div>
          <p class="assembly-card-desc">Hand-assembled by Gravora, ready to display.</p>
        </button>
      `;
    }
    grid.innerHTML = html;
    renderHowItWorks();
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

  function renderCloudPdp(rawProd) {
    const allProds = window.GRAVORA_PRODUCTS || [];
    const p = window.GravoraProductSchema
      ? window.GravoraProductSchema.normalizeProduct(rawProd, allProds)
      : rawProd;

    state.product = p;
    state.variant = (p.variants && p.variants.length > 0) ? p.variants[0] : null;
    state.assembly = p.assemblyConfig?.enabled ? (p.assemblyConfig.enableDiy !== false ? 'diy' : 'assembled') : null;
    state.options = {};
    state.qty = 1;

    document.body.classList.add('has-pdp-sticky-bar');

    const main = document.querySelector('main.wrap');
    if (!main) return;

    document.title = `${p.name} — GRAVORA Handcrafted`;
    const cfg = window.GravoraConfigurator;
    const bp = window.GRAVORA_BASE_PATH || '../';
    const images = (p.images && p.images.length > 0) ? p.images : [{ url: 'assets/hero-multi-material.jpg', caption: p.name }];
    const primaryUrl = resolveImg(images[0].url, bp);
    const minPrice = cfg ? cfg.getMinPrice(p) : (Number(p.price) || 0);
    const siblings = cfg ? cfg.getFamilySiblings(p) : [];

    const thumbsHtml = images.map((img, i) => `
      <div class="gallery-thumb-item ${i === 0 ? 'active' : ''}" onclick="GravoraCloudPdp.setMainImage('${escapeHtml(resolveImg(img.url, bp))}', this)">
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
          <span id="selectedVariantLabel" style="color: var(--bronze-gold); font-weight: normal;">${escapeHtml(cfg ? cfg.cleanLabel(state.variant.name) : state.variant.name)}</span>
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
        <div class="pdp-block-title"><span>Personalisation Details</span></div>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${customFields.map(f => `
            <div class="custom-field" style="margin: 0;">
              <label for="custom_${escapeHtml(f.id)}">${escapeHtml(f.label)}${f.required ? ' *' : ''}</label>
              <input type="text" id="custom_${escapeHtml(f.id)}" name="${escapeHtml(f.id)}" data-field-label="${escapeHtml(f.label)}" class="custom-input" placeholder="${escapeHtml(f.placeholder || '')}" ${f.maxLength ? `maxlength="${f.maxLength}"` : ''} ${f.required ? 'required' : ''} oninput="GravoraCloudPdp.updatePreview()">
            </div>
          `).join('')}
        </div>
        <div style="font-size: 0.78rem; color: var(--walnut-deep); background: var(--sand-soft); padding: 8px 12px; border-radius: var(--radius-sm); margin-top: 10px;">We'll send you a preview on WhatsApp before engraving.</div>
        <div style="background: var(--cream-clean); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 12px; margin-top: 10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <span style="font-size:0.8125rem; font-weight:700; color:var(--walnut-deep);">Live Engraving Preview &amp; Font</span>
            <select id="pdpEngravingFont" onchange="GravoraCloudPdp.updatePreview()" style="padding:5px 10px; border:1px solid var(--border-light); border-radius:6px; font-size:0.8125rem; background:#fff;">
              <option value="Cormorant Garamond, serif">Classic Serif</option>
              <option value="Cormorant Garamond, serif; font-style: italic">Italic Script</option>
              <option value="Inter, sans-serif">Clean Sans</option>
              <option value="Noto Sans Devanagari, sans-serif">Devanagari / Hindi</option>
            </select>
          </div>
          <div id="pdpEngravingPreviewText" style="background:#ebd9be; color:#3d2410; border:1px solid #d4b992; border-radius:6px; padding:14px; text-align:center; font-size:1.35rem; min-height:54px; display:flex; align-items:center; justify-content:center; font-family:'Cormorant Garamond', serif;">Your Text Preview</div>
        </div>
      </div>
    ` : '';

    const specsRows = Object.entries(p.specifications || {}).map(([k, v]) => `
      <tr>
        <th style="text-align:left; padding:8px 10px; border-bottom:1px solid var(--border-subtle); color:var(--gray-brown-muted); width:38%;">${escapeHtml(k)}</th>
        <td style="padding:8px 10px; border-bottom:1px solid var(--border-subtle); color:var(--charcoal-ink);">${escapeHtml(String(v))}</td>
      </tr>
    `).join('');

    const relatedProducts = (p.relatedProductSlugs || [])
      .map(slug => allProds.find(x => x.slug === slug && x.publishStatus !== 'draft' && x.status !== 'draft'))
      .filter(Boolean)
      .slice(0, 4);

    const relatedHtml = relatedProducts.length ? `
      <section class="section-padding" style="border-top: 1px solid var(--border-light); margin-top: 32px;">
        <div class="section-header">
          <span class="eyebrow">Complementary Creations</span>
          <h2>You May Also Like</h2>
        </div>
        <div class="product-grid">
          ${relatedProducts.map(rp => {
            const rpImg = resolveImg(rp.images?.[0]?.url, bp);
            const rpMin = cfg ? cfg.getMinPrice(rp) : (Number(rp.price) || 0);
            const isConf = cfg ? cfg.isConfigurableProduct(rp) : false;
            return `
              <article class="product-card" data-id="${escapeHtml(rp.id)}">
                <div class="card-media">
                  <a href="${bp}products/${encodeURIComponent(rp.slug)}/">
                    <img src="${escapeHtml(rpImg)}" alt="${escapeHtml(rp.name)}" loading="lazy">
                  </a>
                </div>
                <div class="card-body">
                  <h3 class="card-title"><a href="${bp}products/${encodeURIComponent(rp.slug)}/">${escapeHtml(rp.name)}</a></h3>
                  <div class="card-price-row"><span class="card-price">From ₹${rpMin}</span></div>
                  <div class="card-actions">
                    <button class="btn btn-primary btn-sm btn-add-cart" onclick="GravoraCart.addFromCard(window.GRAVORA_PRODUCTS.find(x => x.id === '${escapeHtml(rp.id)}'))">${isConf ? 'Choose Options' : 'Add to Cart'}</button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    ` : '';

    main.innerHTML = `
      <div id="cloudPdpContainer">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${bp}index.html">Home</a>
          <span>/</span>
          <a href="${bp}products/">Catalog</a>
          <span>/</span>
          <a href="${bp}products/?cat=${encodeURIComponent((p.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">${escapeHtml(p.category || 'Catalog')}</a>
          <span>/</span>
          <span>${escapeHtml(p.name)}</span>
        </nav>

        <div class="pdp-grid">
          <div class="pdp-gallery-col">
            <div class="pdp-gallery">
              <div class="gallery-thumbs">${thumbsHtml}</div>
              <div class="gallery-main-view" onclick="if(window.GravoraApp?.openLightbox) GravoraApp.openLightbox(document.getElementById('pdpMainImage').src)">
                <img id="pdpMainImage" class="gallery-main-img" src="${escapeHtml(primaryUrl)}" alt="${escapeHtml(p.name)}">
                <div class="gallery-zoom-hint">🔍 Tap to Expand</div>
              </div>
            </div>
            <p style="font-size: 0.78rem; color: var(--gray-brown-muted); margin-top: 8px; line-height: 1.45;">
              Each piece is handcrafted after you order. Natural wood grain, tone and burn shade vary slightly, so your piece will be unique.
            </p>
          </div>

          <div class="pdp-info">
            <h1 class="pdp-title">${escapeHtml(p.name)}</h1>
            <div style="font-size: 0.8125rem; font-weight: 600; color: var(--bronze-gold); margin: 4px 0 6px;">
              Made to order · Ready to dispatch in ${Number(p.manufacturingDays) || 2} working days
            </div>
            <div id="pdpTopRatingSnippet"></div>

            <div class="pdp-price-box" style="margin: 10px 0 14px;">
              <div class="pdp-price-main"><span id="pdpCurrentPrice">₹${minPrice}</span></div>
              <div style="font-size: 0.75rem; color: var(--gray-brown-muted); margin-top: 2px;">Delivery charges calculated separately based on your PIN code.</div>
            </div>

            <p style="font-size: 0.9375rem; line-height: 1.6; color: var(--charcoal-ink); margin-bottom: 16px;">${escapeHtml(p.shortDescription || p.description || '')}</p>

            ${modelSwitcherHtml}
            ${variantsHtml}

            <div class="pdp-section-block" id="pdpAssemblySection" style="display: none;">
              <div class="pdp-block-title"><span>Choose Assembly Type:</span></div>
              <div class="assembly-cards-grid" id="pdpAssemblyCards"></div>
            </div>

            <div id="pdpOptionGroupsContainer"></div>
            ${customHtml}

            <div class="pdp-section-block" style="display: flex; align-items: center; gap: 14px; flex-wrap: wrap;">
              <label style="font-size: 0.8125rem; font-weight: 700; color: var(--charcoal-ink);">Quantity:</label>
              <div class="quantity-control">
                <button type="button" class="qty-btn" onclick="GravoraCloudPdp.stepQty(-1)" aria-label="Decrease quantity">-</button>
                <input type="number" id="pdpQtyInput" class="qty-input" value="1" min="1" max="50" step="1" oninput="GravoraCloudPdp.onQtyChange(this.value)">
                <button type="button" class="qty-btn" onclick="GravoraCloudPdp.stepQty(1)" aria-label="Increase quantity">+</button>
              </div>
            </div>

            <div class="pin-checker-box" style="margin-top: 12px;">
              <label for="pdpPinInput">Check Delivery &amp; Timelines:</label>
              <div class="pin-input-group">
                <input class="pin-input" id="pdpPinInput" type="text" inputmode="numeric" maxlength="6" placeholder="Enter 6-digit PIN">
                <button class="btn btn-secondary btn-sm" id="pdpPinBtn" type="button">Check</button>
              </div>
              <div id="pdpPinResult" class="pin-result-msg"></div>
            </div>

            <div class="creation-summary-box" id="pdpCreationSummary"></div>

            <div class="pdp-purchase-actions">
              <button type="button" class="btn btn-primary btn-lg" onclick="GravoraCloudPdp.addToCart()">Add to Cart</button>
              <button type="button" class="btn btn-whatsapp btn-lg" onclick="GravoraCloudPdp.checkoutWithAddress()">Buy Now →</button>
            </div>

            <div style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap;">
              <a class="btn btn-ghost btn-sm" href="https://wa.me/917447444973?text=${encodeURIComponent(`Hi GRAVORA! I'm interested in ${p.name}`)}" target="_blank" rel="noopener" onclick="GravoraApp.openWhatsApp('product', { name: '${escapeHtml(p.name)}', url: window.location.href }); return false;">Ask a Question</a>
              <button class="btn btn-ghost btn-sm" type="button" onclick="GravoraApp.shareProduct('${escapeHtml(p.name)}')">Share Product</button>
            </div>
          </div>
        </div>

        <section id="pdpHowItWorksBlock" style="display: none;"></section>

        <section class="pdp-accordions">
          <details class="pdp-accordion-item" open>
            <summary>Product Details &amp; Specifications</summary>
            <div class="pdp-accordion-body">
              <p>${escapeHtml(p.description || p.shortDescription || '')}</p>
              ${specsRows ? `<table style="width:100%; border-collapse:collapse; margin-top:12px; font-size:0.875rem;">${specsRows}</table>` : ''}
            </div>
          </details>
          <details class="pdp-accordion-item">
            <summary>What's Included</summary>
            <div class="pdp-accordion-body" id="pdpWhatsIncludedBody">
              <p>Your handcrafted <strong>${escapeHtml(p.name)}</strong>, protective padded packaging, and care instructions.</p>
            </div>
          </details>
          <details class="pdp-accordion-item" id="pdpAssemblyAccordion" style="display: none;">
            <summary>Assembly Instructions</summary>
            <div class="pdp-accordion-body" id="pdpAssemblyAccordionBody"></div>
          </details>
          <details class="pdp-accordion-item">
            <summary>Shipping &amp; Delivery</summary>
            <div class="pdp-accordion-body">
              <p>${escapeHtml(p.deliveryInfo || '')}</p>
            </div>
          </details>
          <details class="pdp-accordion-item">
            <summary>Care Instructions</summary>
            <div class="pdp-accordion-body">
              <p>${escapeHtml(p.careInstructions || '')}</p>
            </div>
          </details>
        </section>

        <section id="customerReviewsSection"><div id="productReviewsContainer"></div></section>
        ${relatedHtml}
      </div>

      <div class="mobile-sticky-bar">
        <div class="mobile-sticky-price">
          <span>Total:</span>
          <strong id="mobileStickyPrice">₹${minPrice}</strong>
        </div>
        <div class="mobile-sticky-actions">
          <button class="btn btn-primary btn-sm" onclick="GravoraCloudPdp.addToCart()">Add to Cart</button>
          <button class="btn btn-whatsapp btn-sm" onclick="GravoraCloudPdp.checkoutWithAddress()">Buy Now →</button>
        </div>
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

    if ((!found || window.GravoraSupabase?.getClient()) && window.GravoraSupabase?.getClient()) {
      try {
        const { data } = await window.GravoraSupabase.getClient()
          .from('catalog_state')
          .select('products')
          .eq('id', 'main')
          .maybeSingle();
        if (data && Array.isArray(data.products)) {
          window.GRAVORA_PRODUCTS = data.products;
          found = findMatch(data.products) || found;
        }
      } catch (e) {
        console.warn('[Gravora Cloud PDP] Fetch failed:', e);
      }
    }

    if (found && found.publishStatus !== 'draft' && found.status !== 'draft') {
      renderCloudPdp(found);
    } else if (main) {
      const bp = window.GRAVORA_BASE_PATH || '../';
      main.innerHTML = `
        <div style="padding: 80px 20px; text-align: center;">
          <h1>Creation Not Found</h1>
          <p style="color: var(--gray-brown-muted); margin: 12px 0 24px;">This creation may have been removed or is not yet published.</p>
          <a href="${bp}products/" class="btn btn-primary">Explore Full Catalog</a>
        </div>
      `;
    }
  }

  window.GravoraCloudPdp = {
    setMainImage(url, thumbEl) {
      const img = document.getElementById('pdpMainImage');
      if (img) img.src = url;
      document.querySelectorAll('#cloudPdpContainer .gallery-thumb-item').forEach(t => t.classList.remove('active'));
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
    updatePreview() {
      const box = document.getElementById('pdpEngravingPreviewText');
      const fontSel = document.getElementById('pdpEngravingFont');
      if (box) {
        const vals = Array.from(document.querySelectorAll('#cloudPdpContainer .custom-input')).map(i => i.value.trim()).filter(Boolean);
        box.textContent = vals.length ? vals.join(' · ') : 'Your Text Preview';
        if (fontSel) {
          box.style.fontFamily = fontSel.value.split(';')[0];
          box.style.fontStyle = fontSel.value.includes('italic') ? 'italic' : 'normal';
        }
      }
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
      if (!validatePersonalization()) return;
      const s = getConfigState();
      if (window.GravoraConfigurator) {
        const chk = window.GravoraConfigurator.validateState(state.product, s);
        if (!chk.valid) { window.GravoraApp?.showToast(chk.message); return; }
      }
      window.GravoraCart?.addItem(state.product, state.variant, s.customization, state.qty, state.assembly, state.options);
    },
    orderOnWhatsApp() {
      if (!validatePersonalization()) return;
      const s = getConfigState();
      if (window.GravoraConfigurator) {
        const chk = window.GravoraConfigurator.validateState(state.product, s);
        if (!chk.valid) { window.GravoraApp?.showToast(chk.message); return; }
      }
      window.GravoraCart?.orderDirectProductOnWhatsApp(state.product, s);
    },
    checkoutWithAddress() {
      if (!validatePersonalization()) return;
      const s = getConfigState();
      if (window.GravoraConfigurator) {
        const chk = window.GravoraConfigurator.validateState(state.product, s);
        if (!chk.valid) { window.GravoraApp?.showToast(chk.message); return; }
      }
      const pin = document.getElementById('pdpPinInput')?.value || '';
      window.GravoraCart?.startBuyNow(state.product, state.variant, s.customization, state.qty, state.assembly, state.options, pin);
    }
  };

  document.addEventListener('DOMContentLoaded', initCloudPdp);
})();
