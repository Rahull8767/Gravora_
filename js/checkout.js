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
  let priceChangePendingConfirmation = false;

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
    const changedItems = [];

    checkoutItems = checkoutItems.map(item => {
      const prod = products.find(p => p.id === item.productId || p.slug === item.slug);
      if (!prod || !cfg) return item;
      const variant = (prod.variants || []).find(v => v.id === item.variantId) || prod.variants?.[0] || null;
      const qty = Math.max(1, Number(item.quantity) || 1);
      const pricing = cfg.calculatePricing(prod, {
        variant,
        assembly: item.assembly,
        options: item.options || {},
        customization: item.customization || {},
        quantity: qty
      });
      const authUnit = pricing.unitPrice;
      const authLine = pricing.lineTotal ?? pricing.totalPrice ?? (authUnit * qty);
      const changed = authUnit !== item.unitPrice || authLine !== item.lineTotal;
      if (changed) {
        changedItems.push({
          name: item.name,
          savedUnit: item.unitPrice,
          currentUnit: authUnit
        });
      }
      return Object.assign({}, item, {
        authoritativeUnitPrice: authUnit,
        authoritativeLineTotal: authLine,
        priceChanged: changed,
        extraPrepDays: pricing.extraPrepDays || item.extraPrepDays || 0
      });
    });

    priceChangePendingConfirmation = changedItems.length > 0;
    const noticeEl = document.getElementById('checkoutPriceNotice');
    if (noticeEl) {
      if (priceChangePendingConfirmation) {
        const savedSub = checkoutItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
        const authSub = checkoutItems.reduce((s, i) => s + (i.authoritativeLineTotal || i.lineTotal || 0), 0);
        noticeEl.innerHTML = `
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;">
            <div>
              <strong>Catalog prices have changed:</strong>
              ${changedItems.map(c => `${c.name} (Saved ₹${c.savedUnit} → Current ₹${c.currentUnit})`).join(' · ')}.
              Subtotal: <strong>₹${savedSub} → ₹${authSub}</strong>.
            </div>
            <button type="button" id="checkoutConfirmPricesBtn" class="btn btn-primary btn-sm" onclick="GravoraCheckout.confirmUpdatedPrices()">Confirm Updated Prices</button>
          </div>
        `;
        noticeEl.style.display = 'block';
      } else {
        noticeEl.style.display = 'none';
      }
    }
  }

  function confirmUpdatedPrices() {
    checkoutItems = checkoutItems.map(item => {
      if (!item.priceChanged) return item;
      const unit = item.authoritativeUnitPrice ?? item.unitPrice;
      const line = item.authoritativeLineTotal ?? (unit * (item.quantity || 1));
      return Object.assign({}, item, {
        unitPrice: unit,
        lineTotal: line,
        priceChanged: false
      });
    });
    if (checkoutMode !== 'buynow' && window.GravoraCart && typeof window.GravoraCart.confirmUpdatedPrices === 'function') {
      window.GravoraCart.confirmUpdatedPrices();
    } else if (checkoutMode === 'buynow') {
      try {
        if (checkoutItems[0]) {
          sessionStorage.setItem('gravora_buy_now_item', JSON.stringify(checkoutItems[0]));
        }
      } catch (e) {}
    }
    priceChangePendingConfirmation = false;
    const noticeEl = document.getElementById('checkoutPriceNotice');
    if (noticeEl) noticeEl.style.display = 'none';
    renderOrderSummary();
    window.GravoraApp?.showToast('Updated catalog prices confirmed.');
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

    // Live postal PIN lookup (silent fallback if offline/blocked)
    if (typeof fetch === 'function') {
      fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(cleanPin)}`)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          const po = Array.isArray(data) && data[0]?.Status === 'Success' && data[0]?.PostOffice?.[0];
          if (!po) return;
          if (cityInput && !cityInput.dataset.userEdited && po.District) cityInput.value = po.District;
          if (stateInput && !stateInput.dataset.userEdited && po.State) stateInput.value = po.State;
        })
        .catch(() => {});
    }

    const extraPrep = getMaxExtraPrepDays();
    const hasPersonalization = checkoutItems.some(i => Object.values(i.customization || {}).some(v => v && String(v).trim()));
    const isMadeToOrder = extraPrep > 0 || hasPersonalization;

    if (window.GravoraDelivery) {
      const cityHint = cityInput?.value || '';
      verifiedEstimate = window.GravoraDelivery.calculateEstimate(cleanPin, isMadeToOrder, cityHint);
      if (verifiedEstimate && verifiedEstimate.isNagpur) {
        if (extraPrep > 0) {
          verifiedEstimate.headline = `Estimated Delivery in ${extraPrep + 1}–${extraPrep + 2} Working Days (Nagpur Local)`;
          verifiedEstimate.note = `Includes ${extraPrep} day(s) for handcrafted assembly/finishing after order confirmation.`;
        } else {
          verifiedEstimate.headline = `Delivery by Tomorrow (Nagpur Local · ${verifiedEstimate.dateDisplay})`;
        }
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

  const CUSTOMER_DETAILS_KEY = 'gravora_customer_details_v1';
  let currentOrderRef = '';

  function generateOrderRef() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    return `GRV-ORD-${y}${m}${d}-${rand}`;
  }

  function saveCustomerDetails(v) {
    try {
      localStorage.removeItem(CUSTOMER_DETAILS_KEY);
      const remember = document.getElementById('co_rememberDetails')?.checked !== false;
      if (!remember) {
        sessionStorage.removeItem(CUSTOMER_DETAILS_KEY);
        return;
      }
      sessionStorage.setItem(CUSTOMER_DETAILS_KEY, JSON.stringify({
        fullName: v.fullName, phone: v.phone, email: v.email,
        house: v.house, street: v.street, landmark: v.landmark,
        pin: v.pin, city: v.city, state: v.state
      }));
    } catch (_) {}
  }

  function restoreCustomerDetails() {
    try {
      localStorage.removeItem(CUSTOMER_DETAILS_KEY);
      const raw = sessionStorage.getItem(CUSTOMER_DETAILS_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      const map = {
        co_name: d.fullName, co_phone: d.phone, co_email: d.email,
        co_house: d.house, co_street: d.street, co_landmark: d.landmark,
        co_pin: d.pin, co_city: d.city, co_state: d.state
      };
      Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el && val && !el.value) el.value = val;
      });
    } catch (_) {}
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
      giftNote: (document.getElementById('co_giftNote')?.value || '').trim(),
      hidePrice: Boolean(document.getElementById('co_hidePrice')?.checked),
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
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const errBox = document.getElementById('checkoutFormError');
    if (errBox) { errBox.style.display = 'none'; errBox.textContent = ''; }

    revalidateItemsAgainstCatalog();
    if (priceChangePendingConfirmation) {
      const msg = 'Please confirm the updated catalog prices at the top before reviewing your order.';
      if (errBox) {
        errBox.textContent = msg;
        errBox.style.display = 'block';
      }
      window.GravoraApp?.showToast(msg);
      document.getElementById('checkoutPriceNotice')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const v = getFormValues();
    const check = validateCheckoutForm(v);
    if (!check.valid) {
      if (errBox) {
        errBox.textContent = check.msg;
        errBox.style.display = 'block';
      }
      window.GravoraApp?.showToast(check.msg);
      const targetEl = document.getElementById(check.el);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.focus();
      }
      return;
    }

    updatePinAutofillAndEstimate(v.pin);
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
    const orderRef = currentOrderRef || (currentOrderRef = generateOrderRef());
    const lines = [
      'Hello GRAVORA,',
      '',
      `Order Reference: ${orderRef}`,
      'I would like to place the following order:',
      '',
      'ORDER SUMMARY',
      ''
    ];

    checkoutItems.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name}`);
      if (item.assemblyLabel) lines.push(`   Assembly: ${item.assemblyLabel}`);
      if (item.variantName && item.variantName !== 'Standard') lines.push(`   Variant: ${item.variantName}`);
      if (Array.isArray(item.optionsSummary)) {
        item.optionsSummary.forEach(s => lines.push(`   ${s}`));
      }
      const custEntries = Object.entries(item.customization || {}).filter(([, val]) => val && String(val).trim());
      if (custEntries.length > 0) {
        lines.push(`   Personalisation: ${custEntries.map(([k, val]) => `${k}: ${String(val).trim()}`).join(' | ')}`);
      }
      lines.push(`   Qty: ${item.quantity} | Unit Price: ₹${item.unitPrice}`);
      lines.push('');
    });

    const subtotal = checkoutItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
    lines.push(`Estimated Subtotal: ₹${subtotal}`);
    lines.push('Shipping: to be confirmed');
    if (v.hidePrice) {
      lines.push('Gift Preference: This is a gift — do not include price on package/slip');
    }
    if (v.giftNote) {
      lines.push(`Gift Note: ${v.giftNote}`);
    }
    lines.push('');
    lines.push('CUSTOMER DETAILS');
    lines.push(`Name: ${v.fullName}`);
    lines.push(`Mobile: +91 ${v.phone.replace(/\D/g, '').slice(-10)}`);
    if (v.email) lines.push(`Email: ${v.email}`);
    lines.push(`Address: ${[v.house, v.street, v.landmark].filter(Boolean).join(', ')}`);
    lines.push(`City / State / PIN: ${v.city}, ${v.state} - ${v.pin}`);
    lines.push(`Estimated Delivery: ${verifiedEstimate ? verifiedEstimate.headline : '5–7 Working Days'}`);
    if (v.notes) {
      lines.push(`Notes: ${v.notes}`);
    }
    lines.push('');
    lines.push('Please confirm final price, shipping & payment details. Thank you.');

    return lines.join('\n');
  }

  function confirmOrderViaWhatsApp() {
    revalidateItemsAgainstCatalog();
    if (priceChangePendingConfirmation) {
      renderOrderSummary();
      window.GravoraApp?.showToast('Catalog prices changed. Please confirm updated prices before sending your order.');
      editCheckoutInfo();
      document.getElementById('checkoutPriceNotice')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const v = getFormValues();
    const check = validateCheckoutForm(v);
    if (!check.valid) {
      window.GravoraApp?.showToast(check.msg);
      editCheckoutInfo();
      return;
    }

    saveCustomerDetails(v);
    const orderRef = currentOrderRef || (currentOrderRef = generateOrderRef());
    const message = buildStructuredWhatsAppMessage(v);

    // Best-effort log order request to Supabase (never blocks WhatsApp)
    try {
      const supabase = window.GravoraSupabase?.getClient();
      if (supabase) {
        const subtotal = checkoutItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
        supabase.from('order_requests').insert({
          order_ref: orderRef,
          customer_name: v.fullName,
          customer_phone_last4: v.phone.replace(/\D/g, '').slice(-4),
          pin_code: v.pin,
          city: v.city,
          state: v.state,
          items: checkoutItems,
          estimated_subtotal: subtotal,
          gift_note: v.giftNote,
          hide_price: v.hidePrice,
          status: 'Requested'
        }).then(() => {}, () => {});
      }
    } catch (_) {}

    window.GravoraApp?.trackEvent?.('whatsapp_order_click', { order_ref: orderRef, value: checkoutItems.reduce((s, i) => s + (i.lineTotal || 0), 0) });

    const waUrl = window.GravoraApp?.buildWhatsAppLink
      ? window.GravoraApp.buildWhatsAppLink('message', { message })
      : `https://wa.me/${window.GRAVORA_CONFIG?.whatsappNumber || '917447444973'}?text=${encodeURIComponent(message)}`;

    const win = window.open(waUrl, '_blank');
    if (!win) window.location.href = waUrl;

    window.GravoraApp?.showToast('Order request prepared! Send the WhatsApp message to continue.');
  }

  document.addEventListener('DOMContentLoaded', () => {
    currentOrderRef = generateOrderRef();
    restoreCustomerDetails();
    loadCheckoutItems();
    renderOrderSummary();

    const pinEl = document.getElementById('co_pin');
    if (pinEl) {
      pinEl.addEventListener('input', (e) => updatePinAutofillAndEstimate(e.target.value));
      pinEl.addEventListener('change', (e) => updatePinAutofillAndEstimate(e.target.value));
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
    reviewOrder: handleReviewOrderSubmit,
    editCheckoutInfo,
    confirmOrderViaWhatsApp,
    confirmUpdatedPrices,
    buildStructuredWhatsAppMessage
  };
})();
