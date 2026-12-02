/**
 * GRAVORA V3 — DEDICATED CHECKOUT & ORDER REVIEW CONTROLLER
 * Supports both Cart Checkout (?mode=cart) and Single-Product Buy Now (?mode=buynow).
 * Validates contact, address, PIN delivery timelines, and authoritative catalog pricing
 * before generating a structured WhatsApp order request.
 */

(function() {
  'use strict';

  let checkoutMode = 'cart';
  let checkoutItems = [];
  let currentStep = 'form'; // 'form' | 'review'
  let verifiedEstimate = null;

  const PIN_REGION_HINTS = [
    { prefix: '440', city: 'Nagpur', state: 'Maharashtra' },
    { prefix: '441', city: 'Nagpur District', state: 'Maharashtra' },
    { prefix: '400', city: 'Mumbai', state: 'Maharashtra' },
    { prefix: '411', city: 'Pune', state: 'Maharashtra' },
    { prefix: '110', city: 'New Delhi', state: 'Delhi' },
    { prefix: '560', city: 'Bengaluru', state: 'Karnataka' },
    { prefix: '500', city: 'Hyderabad', state: 'Telangana' },
    { prefix: '600', city: 'Chennai', state: 'Tamil Nadu' },
    { prefix: '700', city: 'Kolkata', state: 'West Bengal' },
    { prefix: '380', city: 'Ahmedabad', state: 'Gujarat' },
    { prefix: '302', city: 'Jaipur', state: 'Rajasthan' }
  ];

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadCheckoutItems() {
    const params = new URLSearchParams(window.location.search);
    checkoutMode = params.get('mode') === 'buynow' ? 'buynow' : 'cart';

    if (checkoutMode === 'buynow') {
      try {
        const raw = sessionStorage.getItem('gravora_buy_now_item');
        if (raw) {
          const item = JSON.parse(raw);
          if (item && item.productId) {
            checkoutItems = [item];
          }
        }
      } catch (e) {}
    } else {
      checkoutItems = window.GravoraCart ? window.GravoraCart.getItems() : [];
    }

    revalidateItemsAgainstCatalog();
  }

  function revalidateItemsAgainstCatalog() {
    const products = window.GRAVORA_PRODUCTS || [];
    const cfg = window.GravoraConfigurator;
    let priceChangedWarning = false;

    checkoutItems = checkoutItems.map(item => {
      const prod = products.find(p => p.id === item.productId || p.slug === item.slug);
      if (!prod || !cfg) return item;
      const variant = (prod.variants || []).find(v => v.id === item.variantId) || prod.variants?.[0] || null;
      const pricing = cfg.calculatePricing(prod, {
        variant,
        assembly: item.assembly,
        options: item.options || {},
        customization: item.customization || {},
        quantity: item.quantity
      });
      if (pricing.unitPrice !== item.unitPrice) {
        priceChangedWarning = true;
      }
      return Object.assign({}, item, {
        unitPrice: pricing.unitPrice,
        lineTotal: pricing.totalPrice,
        extraPrepDays: pricing.extraPrepDays || item.extraPrepDays || 0
      });
    });

    const noticeEl = document.getElementById('checkoutPriceNotice');
    if (noticeEl) {
      noticeEl.style.display = priceChangedWarning ? 'block' : 'none';
    }
  }

  function getMaxExtraPrepDays() {
    return checkoutItems.reduce((max, item) => Math.max(max, Number(item.extraPrepDays) || 0), 0);
  }

  function updatePinAutofillAndEstimate(pin) {
    const cleanPin = (pin || '').trim();
    const cityInput = document.getElementById('co_city');
    const stateInput = document.getElementById('co_state');
    const estEl = document.getElementById('coDeliveryEstimateBox');

    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      verifiedEstimate = null;
      if (estEl) {
        estEl.innerHTML = `<span style="color: var(--gray-brown-muted);">Enter a valid 6-digit PIN code to view your delivery estimate.</span>`;
      }
      renderOrderSummary();
      return;
    }

    const hint = PIN_REGION_HINTS.find(h => cleanPin.startsWith(h.prefix));
    if (hint) {
      if (cityInput && !cityInput.dataset.userEdited) cityInput.value = hint.city;
      if (stateInput && !stateInput.dataset.userEdited) stateInput.value = hint.state;
    }

    const extraPrep = getMaxExtraPrepDays();
    const hasPersonalization = checkoutItems.some(i => Object.values(i.customization || {}).some(v => v && String(v).trim()));
    const isMadeToOrder = extraPrep > 0 || hasPersonalization;

    if (window.GravoraDelivery) {
      verifiedEstimate = window.GravoraDelivery.calculateEstimate(cleanPin, isMadeToOrder);
      if (verifiedEstimate.isNagpur && extraPrep > 0) {
        verifiedEstimate.headline = `Estimated Delivery in ${extraPrep + 1}–${extraPrep + 2} Working Days (Nagpur)`;
        verifiedEstimate.note = `Includes ${extraPrep} day(s) for handcrafted assembly/finishing after order confirmation.`;
      }
    }

    if (estEl && verifiedEstimate) {
      estEl.innerHTML = `
        <strong style="color: var(--walnut-deep); display: block;">${escapeHtml(verifiedEstimate.headline)}</strong>
        <span style="font-size: 0.75rem; color: var(--gray-brown-muted);">${escapeHtml(verifiedEstimate.note || verifiedEstimate.dateDisplay || '')}</span>
      `;
    }
    renderOrderSummary();
  }

  function renderOrderSummary() {
    const listEl = document.getElementById('checkoutItemsSummary');
    const subtotalEl = document.getElementById('checkoutSubtotalVal');
    const estSummaryEl = document.getElementById('checkoutEstSummary');
    const emptyEl = document.getElementById('checkoutEmptyState');
    const mainWrap = document.getElementById('checkoutMainGrid');

    if (!checkoutItems || checkoutItems.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      if (mainWrap) mainWrap.style.display = 'none';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';
    if (mainWrap) mainWrap.style.display = 'grid';

    if (listEl) {
      listEl.innerHTML = checkoutItems.map(item => {
        const imgSrc = (item.image && (item.image.startsWith('http') || item.image.startsWith('data:')))
          ? item.image
          : (item.image || 'assets/hero-multi-material.jpg');
        const customEntries = Object.entries(item.customization || {}).filter(([, v]) => v && String(v).trim());
        return `
          <div style="display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border-subtle);">
            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.name)}" style="width: 56px; height: 56px; object-fit: cover; border-radius: 8px; flex-shrink: 0; background: var(--sand-soft);">
            <div style="flex: 1; min-width: 0;">
              <div style="font-size: 0.875rem; font-weight: 700; color: var(--charcoal-ink);">${escapeHtml(item.name)}</div>
              <div style="font-size: 0.75rem; color: var(--gray-brown-muted);">
                ${item.assemblyLabel ? `<b>${escapeHtml(item.assemblyLabel)}</b> · ` : ''}${escapeHtml(item.variantName || 'Standard')}
              </div>
              ${Array.isArray(item.optionsSummary) && item.optionsSummary.length > 0 ? `<div style="font-size: 0.75rem; color: var(--gray-brown-muted);">${escapeHtml(item.optionsSummary.join(' · '))}</div>` : ''}
              ${customEntries.length > 0 ? `<div style="font-size: 0.75rem; color: var(--walnut-deep);">Personalization: ${customEntries.map(([, v]) => escapeHtml(v)).join(', ')}</div>` : ''}
              <div style="font-size: 0.75rem; color: var(--charcoal-ink); margin-top: 2px;">Qty: <b>${item.quantity}</b> × ₹${item.unitPrice}</div>
            </div>
            <div style="font-weight: 700; color: var(--walnut-deep); font-size: 0.9375rem;">₹${item.lineTotal}</div>
          </div>
        `;
      }).join('');
    }

    const subtotal = checkoutItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
    if (subtotalEl) subtotalEl.textContent = `₹${subtotal}`;
    if (estSummaryEl) {
      estSummaryEl.textContent = verifiedEstimate ? verifiedEstimate.headline : 'Enter PIN code to calculate';
    }
  }

  function getFormValues() {
    return {
      fullName: (document.getElementById('co_name')?.value || '').trim(),
      phone: (document.getElementById('co_phone')?.value || '').trim(),
      email: (document.getElementById('co_email')?.value || '').trim(),
      house: (document.getElementById('co_house')?.value || '').trim(),
      street: (document.getElementById('co_street')?.value || '').trim(),
      landmark: (document.getElementById('co_landmark')?.value || '').trim(),
      pin: (document.getElementById('co_pin')?.value || '').trim(),
      city: (document.getElementById('co_city')?.value || '').trim(),
      state: (document.getElementById('co_state')?.value || '').trim(),
      notes: (document.getElementById('co_notes')?.value || '').trim()
    };
  }

  function validateCheckoutForm(v) {
    if (!v.fullName) return { valid: false, msg: 'Please enter your full name.', el: 'co_name' };
    if (!/^[6-9][0-9]{9}$/.test(v.phone.replace(/\D/g, '').slice(-10))) {
      return { valid: false, msg: 'Please enter a valid 10-digit mobile number.', el: 'co_phone' };
    }
    if (!v.house) return { valid: false, msg: 'Please enter your house or flat number.', el: 'co_house' };
    if (!v.street) return { valid: false, msg: 'Please enter your street or locality.', el: 'co_street' };
    if (!/^[1-9][0-9]{5}$/.test(v.pin)) return { valid: false, msg: 'Please enter a valid 6-digit PIN code.', el: 'co_pin' };
    if (!v.city) return { valid: false, msg: 'Please enter your city.', el: 'co_city' };
    if (!v.state) return { valid: false, msg: 'Please enter your state.', el: 'co_state' };
    return { valid: true };
  }

  function handleReviewOrderSubmit(e) {
    e.preventDefault();
    const v = getFormValues();
    const check = validateCheckoutForm(v);
    if (!check.valid) {
      window.GravoraApp?.showToast(check.msg);
      document.getElementById(check.el)?.focus();
      return;
    }

    currentStep = 'review';
    const formPanel = document.getElementById('checkoutFormPanel');
    const reviewPanel = document.getElementById('checkoutReviewPanel');
    const reviewDetails = document.getElementById('checkoutReviewDetails');

    const addressParts = [v.house, v.street, v.landmark, `${v.city}, ${v.state} - ${v.pin}`].filter(Boolean);
    if (reviewDetails) {
      reviewDetails.innerHTML = `
        <div style="display: grid; gap: 12px;">
          <div style="background: var(--cream-clean); padding: 14px; border-radius: 10px; border: 1px solid var(--border-light);">
            <div style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--bronze-gold); margin-bottom: 4px;">Contact Information</div>
            <div><b>${escapeHtml(v.fullName)}</b> · ${escapeHtml(v.phone)}${v.email ? ` · ${escapeHtml(v.email)}` : ''}</div>
          </div>
          <div style="background: var(--cream-clean); padding: 14px; border-radius: 10px; border: 1px solid var(--border-light);">
            <div style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--bronze-gold); margin-bottom: 4px;">Delivery Address</div>
            <div>${escapeHtml(addressParts.join(', '))}</div>
            <div style="font-size: 0.8125rem; color: var(--walnut-deep); margin-top: 4px;"><b>Estimated Delivery:</b> ${escapeHtml(verifiedEstimate ? verifiedEstimate.headline : '5–7 working days')}</div>
          </div>
          ${v.notes ? `
            <div style="background: var(--cream-clean); padding: 14px; border-radius: 10px; border: 1px solid var(--border-light);">
              <div style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--bronze-gold); margin-bottom: 4px;">Order Notes</div>
              <div>${escapeHtml(v.notes)}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (formPanel) formPanel.style.display = 'none';
    if (reviewPanel) reviewPanel.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function editCheckoutInfo() {
    currentStep = 'form';
    const formPanel = document.getElementById('checkoutFormPanel');
    const reviewPanel = document.getElementById('checkoutReviewPanel');
    if (formPanel) formPanel.style.display = 'block';
    if (reviewPanel) reviewPanel.style.display = 'none';
  }

  function buildStructuredWhatsAppMessage(v) {
    const lines = [
      'Hello Gravora,',
      '',
      'I would like to place the following order.',
      '',
      'ORDER DETAILS',
      ''
    ];

    checkoutItems.forEach((item, idx) => {
      lines.push(`Product ${idx + 1}: ${item.name}`);
      if (item.assemblyLabel) lines.push(`Assembly: ${item.assemblyLabel}`);
      if (item.variantName && item.variantName !== 'Standard') lines.push(`Finish / Design: ${item.variantName}`);
      if (Array.isArray(item.optionsSummary)) {
        item.optionsSummary.forEach(s => lines.push(s));
      }
      const custEntries = Object.entries(item.customization || {}).filter(([, val]) => val && String(val).trim());
      if (custEntries.length > 0) {
        lines.push(`Personalization: ${custEntries.map(([, val]) => String(val).trim()).join(', ')}`);
      }
      lines.push(`Quantity: ${item.quantity}`);
      lines.push(`Unit Price: ₹${item.unitPrice}`);
      lines.push('');
    });

    const subtotal = checkoutItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
    lines.push(`Merchandise Subtotal: ₹${subtotal}`);
    lines.push('');
    lines.push('CUSTOMER DETAILS');
    lines.push('');
    lines.push(`Name: ${v.fullName}`);
    lines.push(`Phone: ${v.phone}`);
    if (v.email) lines.push(`Email: ${v.email}`);
    lines.push(`Address: ${[v.house, v.street, v.landmark].filter(Boolean).join(', ')}`);
    lines.push(`PIN Code: ${v.pin}`);
    lines.push(`City: ${v.city}`);
    lines.push(`State: ${v.state}`);
    lines.push('');
    lines.push(`Estimated Delivery: ${verifiedEstimate ? verifiedEstimate.headline : '5–7 Working Days'}`);
    if (v.notes) {
      lines.push('');
      lines.push(`Additional Notes: ${v.notes}`);
    }
    lines.push('');
    lines.push('Please confirm availability, shipping charges and final payable amount.');
    lines.push('');
    lines.push('Thank you.');

    return lines.join('\n');
  }

  function confirmOrderViaWhatsApp() {
    const v = getFormValues();
    const check = validateCheckoutForm(v);
    if (!check.valid) {
      window.GravoraApp?.showToast(check.msg);
      editCheckoutInfo();
      return;
    }

    const message = buildStructuredWhatsAppMessage(v);
    const whatsappNum = window.GRAVORA_CONFIG?.whatsappNumber || '917447444973';
    const waUrl = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(message)}`;

    const win = window.open(waUrl, '_blank');
    if (!win) window.location.href = waUrl;

    window.GravoraApp?.showToast('Order request prepared! Send the WhatsApp message to continue.');
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadCheckoutItems();
    renderOrderSummary();

    const savedPin = window.GravoraDelivery?.getSavedPin() || sessionStorage.getItem('gravora_last_pin') || '';
    const pinEl = document.getElementById('co_pin');
    if (pinEl) {
      if (savedPin && !pinEl.value) pinEl.value = savedPin;
      pinEl.addEventListener('input', (e) => updatePinAutofillAndEstimate(e.target.value));
      if (pinEl.value) updatePinAutofillAndEstimate(pinEl.value);
    }

    ['co_city', 'co_state'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        e.target.dataset.userEdited = 'true';
      });
    });

    document.getElementById('checkoutPageForm')?.addEventListener('submit', handleReviewOrderSubmit);
  });

  window.GravoraCheckout = {
    editCheckoutInfo,
    confirmOrderViaWhatsApp,
    buildStructuredWhatsAppMessage
  };
})();
