/**
 * GRAVORA V3 — SHARED PRODUCT CONFIGURATION & DYNAMIC PRICING ENGINE
 * Single source of truth for pricing, option validation, assembly modes,
 * configuration summaries, and cart item identities.
 */

(function() {
  'use strict';

  function cleanLabel(str) {
    if (!str) return '';
    return String(str).replace(/\s*\(\s*\+?\s*₹\s*\d+\s*\)\s*$/g, '').trim();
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

  function getMinPrice(product) {
    if (!product) return 0;
    const ac = product.assemblyConfig;
    let base = Number(product.price) || 0;
    if (ac && ac.enabled) {
      if (ac.enableDiy !== false && Number(ac.diyPrice) > 0) {
        base = Number(ac.diyPrice);
      } else if (ac.enableAssembled !== false && ac.pricingMode === 'independent' && Number(ac.assembledPrice) > 0) {
        base = Number(ac.assembledPrice);
      }
    }
    return base;
  }

  function calculatePricing(product, state) {
    const qty = Math.min(50, Math.max(1, Math.floor(Number(state?.quantity)) || 1));
    if (!product) {
      return { unitPrice: 0, totalPrice: 0, quantity: qty, assemblyDelta: 0, variantOffset: 0, optionsDelta: 0, extraPrepDays: 0 };
    }

    const ac = product.assemblyConfig;
    let base = Number(product.price) || 0;
    let assemblyDelta = 0;
    let extraPrepDays = 0;

    if (ac && ac.enabled) {
      const diyBase = Number(ac.diyPrice) > 0 ? Number(ac.diyPrice) : base;
      if (state?.assembly === 'diy') {
        base = diyBase;
      } else if (state?.assembly === 'assembled') {
        if (ac.pricingMode === 'independent' && Number(ac.assembledPrice) > 0) {
          base = Number(ac.assembledPrice);
          assemblyDelta = base - diyBase;
        } else {
          assemblyDelta = Number(ac.assembledCharge) || 0;
          base = diyBase + assemblyDelta;
        }
        extraPrepDays = Number(ac.extraPrepDays) || 1;
      } else {
        base = diyBase;
      }
    }

    const variantOffset = state?.variant ? (Number(state.variant.priceOffset) || 0) : 0;

    let optionsDelta = 0;
    const selectedOpts = state?.options || {};
    const groups = Array.isArray(product.optionGroups) ? product.optionGroups : [];
    groups.forEach(group => {
      const sel = selectedOpts[group.id];
      if (!sel || !Array.isArray(group.choices)) return;
      const selIds = Array.isArray(sel) ? sel : [sel];
      selIds.forEach(cid => {
        const choice = group.choices.find(c => c.id === cid);
        if (choice) {
          optionsDelta += Number(choice.priceOffset) || 0;
        }
      });
    });

    const unitPrice = Math.max(0, Math.round(base + variantOffset + optionsDelta));
    return {
      unitPrice,
      totalPrice: unitPrice * qty,
      quantity: qty,
      basePrice: base,
      assemblyDelta,
      variantOffset,
      optionsDelta,
      extraPrepDays
    };
  }

  function buildConfigSignature(product, state) {
    const pid = product?.id || '';
    const varId = state?.variant?.id || 'default';
    const asm = (product?.assemblyConfig?.enabled && state?.assembly) ? state.assembly : 'standard';

    const optsObj = {};
    const rawOpts = state?.options || {};
    Object.keys(rawOpts).sort().forEach(k => {
      if (rawOpts[k] !== undefined && rawOpts[k] !== null && rawOpts[k] !== '') {
        optsObj[k] = rawOpts[k];
      }
    });

    const custObj = {};
    const rawCust = state?.customization || {};
    Object.keys(rawCust).sort().forEach(k => {
      const val = typeof rawCust[k] === 'string' ? rawCust[k].trim() : rawCust[k];
      if (val) custObj[k] = val;
    });

    return `${pid}::${varId}::${asm}::${JSON.stringify(optsObj)}::${JSON.stringify(custObj)}`;
  }

  function validateState(product, state) {
    if (!product) return { valid: false, message: 'Product not found.' };

    if (Array.isArray(product.variants) && product.variants.length > 0 && !state?.variant) {
      return { valid: false, message: 'Please select a design / style.', sectionId: 'pdpVariantSection' };
    }

    if (product.assemblyConfig?.enabled && !state?.assembly) {
      return { valid: false, message: 'Please choose Build It Yourself or Fully Assembled.', sectionId: 'pdpAssemblySection' };
    }

    const groups = Array.isArray(product.optionGroups) ? product.optionGroups : [];
    for (const g of groups) {
      if (g.required) {
        const val = state?.options?.[g.id];
        if (!val || (Array.isArray(val) && val.length === 0)) {
          return { valid: false, message: `Please select ${g.name}.`, sectionId: `pdpOptGroup_${g.id}` };
        }
      }
    }

    const fields = Array.isArray(product.personalizationFields) ? product.personalizationFields : [];
    for (const f of fields) {
      if (f.required) {
        const val = state?.customization?.[f.id] || state?.customization?.[f.label] || '';
        if (!String(val).trim()) {
          return { valid: false, message: `Please fill in "${f.label}" to continue.`, sectionId: `custom_${f.id}` };
        }
      }
    }

    return { valid: true };
  }

  function isConfigurableProduct(product) {
    if (!product) return false;
    if (product.assemblyConfig?.enabled) return true;
    if (Array.isArray(product.variants) && product.variants.length > 1) return true;
    if (Array.isArray(product.optionGroups) && product.optionGroups.length > 0) return true;
    if (Array.isArray(product.personalizationFields) && product.personalizationFields.some(f => f.required)) return true;
    return false;
  }

  function isComplexConfigurable(product) {
    if (!product) return false;
    if (product.assemblyConfig?.enabled) return true;
    if (Array.isArray(product.optionGroups) && product.optionGroups.length > 1) return true;
    return false;
  }

  function getFamilySiblings(product) {
    if (!product || !product.familyId) return [];
    const all = window.GRAVORA_PRODUCTS || [];
    return all.filter(p => {
      if (!p || p.familyId !== product.familyId || !p.id || !p.slug) return false;
      const st = String(p.publishStatus || p.status || 'published').toLowerCase();
      if (st === 'hidden' || st === 'draft' || st === 'archived' || p.isAvailable === false) return false;
      if (getMinPrice(p) <= 0) return false;
      const imgUrl = p.images?.[0]?.url;
      if (!imgUrl || String(imgUrl).includes('[OWNER TO FILL]')) return false;
      return true;
    });
  }

  function formatSummaryRows(product, state) {
    const rows = [];
    if (!product) return rows;

    rows.push({ label: 'Model', value: product.modelName || product.name });
    if (state?.variant) {
      rows.push({ label: 'Design', value: cleanLabel(state.variant.name) });
    }
    if (product.assemblyConfig?.enabled && state?.assembly) {
      rows.push({
        label: 'Assembly',
        value: state.assembly === 'diy' ? 'Build It Yourself (DIY Kit)' : 'Fully Assembled'
      });
    }

    const groups = Array.isArray(product.optionGroups) ? product.optionGroups : [];
    groups.forEach(g => {
      const sel = state?.options?.[g.id];
      if (!sel) return;
      const selIds = Array.isArray(sel) ? sel : [sel];
      const labels = selIds.map(cid => {
        const ch = (g.choices || []).find(c => c.id === cid);
        return ch ? ch.label : cid;
      }).filter(Boolean);
      if (labels.length > 0) {
        rows.push({ label: g.name, value: labels.join(', ') });
      }
    });

    const cust = state?.customization || {};
    Object.entries(cust).forEach(([k, v]) => {
      if (v && String(v).trim()) {
        rows.push({ label: k, value: String(v).trim() });
      }
    });

    return rows;
  }

  function renderSummaryBox(product, state, targetId) {
    const el = document.getElementById(targetId);
    if (!el || !product) return;

    const pricing = calculatePricing(product, state);
    const rows = formatSummaryRows(product, state);

    el.innerHTML = `
      <div class="creation-summary-head">
        <span>Your Creation</span>
        <strong>₹${pricing.totalPrice}</strong>
      </div>
      <div class="creation-summary-rows">
        ${rows.map(r => `
          <div class="creation-summary-row">
            <span>${escapeHtml(r.label)}:</span>
            <b>${escapeHtml(r.value)}</b>
          </div>
        `).join('')}
        <div class="creation-summary-row">
          <span>Quantity:</span>
          <b>${pricing.quantity}</b>
        </div>
      </div>
      <div class="creation-summary-foot">
        Merchandise Total: <strong>₹${pricing.totalPrice}</strong> · Delivery charges calculated separately.
      </div>
    `;
  }

  window.GravoraConfigurator = {
    cleanLabel,
    getMinPrice,
    calculatePricing,
    buildConfigSignature,
    validateState,
    isConfigurableProduct,
    isComplexConfigurable,
    getFamilySiblings,
    formatSummaryRows,
    renderSummaryBox
  };
})();
