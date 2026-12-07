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

    checkoutItems = checkoutItems.map(item => {
      const cleanItem = Object.assign({}, item);
      delete cleanItem.priceChanged;
      delete cleanItem.authoritativeUnitPrice;
      delete cleanItem.authoritativeLineTotal;

      const qty = Math.min(50, Math.max(1, Math.floor(Number(cleanItem.quantity)) || 1));
      cleanItem.quantity = qty;

      const prod = products.find(p => p.id === cleanItem.productId || p.slug === cleanItem.slug);
      if (products.length > 0 && !prod) {
        cleanItem.unavailable = true;
        return cleanItem;
      }
      if (prod && cfg) {
        const st = String(prod.publishStatus || prod.status || 'published').toLowerCase();
        if (st === 'draft' || st === 'hidden' || st === 'archived' || prod.isAvailable === false) {
          cleanItem.unavailable = true;
          return cleanItem;
        }
        const variant = (prod.variants || []).find(v => v.id === cleanItem.variantId || v.name === cleanItem.variantName) || prod.variants?.[0] || null;
        const pricing = cfg.calculatePricing(prod, {
          variant,
          assembly: cleanItem.assembly,
          options: cleanItem.options || {},
          customization: cleanItem.customization || {},
          quantity: qty
        });
        const authUnit = Number(pricing?.unitPrice);
        if (Number.isFinite(authUnit) && authUnit > 0) {
          cleanItem.unitPrice = Math.round(authUnit);
          cleanItem.lineTotal = cleanItem.unitPrice * qty;
          cleanItem.unavailable = false;
        } else {
          cleanItem.unavailable = true;
        }
        cleanItem.extraPrepDays = pricing?.extraPrepDays || cleanItem.extraPrepDays || 0;
      } else if (Number.isFinite(Number(cleanItem.unitPrice)) && Number(cleanItem.unitPrice) > 0) {
        cleanItem.unitPrice = Math.round(Number(cleanItem.unitPrice));
        cleanItem.lineTotal = cleanItem.unitPrice * qty;
      } else {
        cleanItem.unavailable = true;
      }

      return cleanItem;
    });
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

    // Centralized PIN lookup via GravoraDelivery (handles cache expiry, AbortController & fallback)
    if (window.GravoraDelivery && typeof window.GravoraDelivery.lookupPostalPin === 'function') {
      const myPin = cleanPin;
      window.GravoraDelivery.lookupPostalPin(cleanPin).then(lookup => {
        if (!lookup || lookup.aborted) return;
        const currentPinVal = (document.getElementById('co_pin')?.value || '').trim();
        if (currentPinVal !== myPin) return;
        if (lookup.valid && !lookup.unverified) {
          if (cityInput && !cityInput.dataset.userEdited && lookup.city && lookup.city !== 'India') {
            cityInput.value = lookup.city;
          }
          if (stateInput && !stateInput.dataset.userEdited && lookup.state) {
            stateInput.value = lookup.state;
          }
        }
        if (lookup.unverified && estEl && verifiedEstimate) {
          estEl.innerHTML = `
            <strong style="color: var(--walnut-deep); display: block;">${escapeHtml(verifiedEstimate.headline)}</strong>
            <span style="font-size: 0.75rem; color: #b45309;">Postal lookup unavailable — location &amp; delivery estimate will be confirmed on WhatsApp.</span>
          `;
        }
      }).catch(() => {});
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
        const imgSrc = window.GravoraImages?.thumb
          ? window.GravoraImages.thumb(item.image, '')
          : ((item.image && (item.image.startsWith('http') || item.image.startsWith('data:')))
            ? item.image
            : (item.image || 'assets/hero-multi-material.jpg'));
        const customEntries = Object.entries(item.customization || {}).filter(([, v]) => v && String(v).trim());
        return `
          <div style="display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border-subtle);">
            <img src="${escapeHtml(imgSrc)}" width="56" height="56" loading="lazy" decoding="async" alt="${escapeHtml(item.name)}" style="width: 56px; height: 56px; object-fit: cover; border-radius: 8px; flex-shrink: 0; background: var(--sand-soft);">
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
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let token = '';
    if (typeof window.crypto !== 'undefined' && typeof window.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(6);
      window.crypto.getRandomValues(bytes);
      for (let i = 0; i < bytes.length; i++) token += chars[bytes[i] % chars.length];
    } else {
      for (let i = 0; i < 6; i++) token += chars[Math.floor(Math.random() * chars.length)];
    }
    return `GRV-ORD-${y}${m}${d}-${token}`;
  }

  function saveCustomerDetails(v) {
    try {
      localStorage.removeItem(CUSTOMER_DETAILS_KEY);
      const remember = document.getElementById('co_rememberDetails')?.checked === true;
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
    renderOrderSummary();

    if (checkoutItems.some(i => i.unavailable)) {
      const msg = 'One or more items in your order are no longer available. Please update your cart.';
      if (errBox) {
        errBox.textContent = msg;
        errBox.style.display = 'block';
      }
      window.GravoraApp?.showToast(msg);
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

  let isSubmittingWhatsApp = false;

  function confirmOrderViaWhatsApp() {
    if (isSubmittingWhatsApp) return;
    isSubmittingWhatsApp = true;
    setTimeout(() => { isSubmittingWhatsApp = false; }, 1800);

    revalidateItemsAgainstCatalog();
    renderOrderSummary();

    if (checkoutItems.some(i => i.unavailable)) {
      const msg = 'One or more items in your order are no longer available. Please update your cart.';
      if (errBox) {
        errBox.textContent = msg;
        errBox.style.display = 'block';
      }
      window.GravoraApp?.showToast(msg);
      return;
    }

    if (checkoutItems.some(i => i.unavailable)) {
      window.GravoraApp?.showToast('One or more items in your order are no longer available. Please update your cart.');
      isSubmittingWhatsApp = false;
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
        }).then(({ error }) => {
          if (error) console.warn('[GravoraCheckout] Order request log warning:', error.message);
        }, (err) => {
          console.warn('[GravoraCheckout] Order request log failed:', err);
        });
      }
    } catch (err) {
      console.warn('[GravoraCheckout] Order request log skipped:', err);
    }

    window.GravoraApp?.trackEvent?.('whatsapp_order_click', { order_ref: orderRef, value: checkoutItems.reduce((s, i) => s + (i.lineTotal || 0), 0) });

    const waUrl = window.GravoraApp?.buildWhatsAppLink
      ? window.GravoraApp.buildWhatsAppLink('message', { message })
      : `https://wa.me/${window.GRAVORA_CONFIG?.whatsappNumber || '917447444973'}?text=${encodeURIComponent(message)}`;

    const win = window.open(waUrl, '_blank', 'noopener');
    if (!win) window.location.href = waUrl;

    window.GravoraApp?.showToast('WhatsApp order message prepared — send it in WhatsApp to submit your request.');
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
    buildStructuredWhatsAppMessage
  };
})();
