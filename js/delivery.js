/**
 * GRAVORA — LOCATION-BASED INDIAN PIN CODE DELIVERY ENGINE
 * Calculates real-world dynamic delivery timelines based on Asia/Kolkata timezone.
 *
 * Rules:
 *  - Nagpur City Delivery: 1 day ("Delivery by Tomorrow" + Green Truck Icon + "Fast Local Delivery Available")
 *  - Rest of India: 5–7 Working Days (Excluding Weekends & Configurable Holidays + "Pan-India Delivery Available")
 *  - Exact 6 numeric digits validation
 *  - Postal PIN dataset / api.postalpincode.in integration with fallback & memory/localStorage cache
 *  - Synchronized across PDP, Cart Drawer, and WhatsApp Checkout
 */

(function(window) {
  'use strict';

  // Configurable Nagpur City PIN codes list (strictly Nagpur Municipal / urban city PINs 440001 - 440037)
  const NAGPUR_CITY_PINS = new Set([
    '440001', '440002', '440003', '440004', '440005', '440006', '440007', '440008', '440009', '440010',
    '440011', '440012', '440013', '440014', '440015', '440016', '440017', '440018', '440019', '440020',
    '440021', '440022', '440023', '440024', '440025', '440026', '440027', '440028', '440029', '440030',
    '440031', '440032', '440033', '440034', '440035', '440036', '440037'
  ]);

  // Known Major Indian Hubs Cache for fast offline / fallback lookups
  const KNOWN_PIN_DATABASE = {
    '110001': { city: 'New Delhi', state: 'Delhi' },
    '400001': { city: 'Mumbai', state: 'Maharashtra' },
    '411001': { city: 'Pune', state: 'Maharashtra' },
    '560001': { city: 'Bengaluru', state: 'Karnataka' },
    '600001': { city: 'Chennai', state: 'Tamil Nadu' },
    '700001': { city: 'Kolkata', state: 'West Bengal' },
    '500001': { city: 'Hyderabad', state: 'Telangana' },
    '380001': { city: 'Ahmedabad', state: 'Gujarat' },
    '302001': { city: 'Jaipur', state: 'Rajasthan' },
    '226001': { city: 'Lucknow', state: 'Uttar Pradesh' },
    '452001': { city: 'Indore', state: 'Madhya Pradesh' },
    '462001': { city: 'Bhopal', state: 'Madhya Pradesh' }
  };

  // Configurable National / Courier Holidays (YYYY-MM-DD format)
  const NATIONAL_HOLIDAYS = [
    '2026-01-26', // Republic Day
    '2026-08-15', // Independence Day
    '2026-10-02', // Gandhi Jayanti
    '2026-11-08', // Diwali / Deepavali
    '2026-12-25'  // Christmas
  ];

  const STORAGE_KEY_PIN = 'gravora_delivery_pin';
  const STORAGE_KEY_INFO = 'gravora_delivery_info';
  const CACHE_KEY_PREFIX = 'gravora_pin_cache_';
  const PIN_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  let activeFetchController = null;

  // Helper: Get Date in Asia/Kolkata timezone
  function getKolkataDate() {
    const now = new Date();
    const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
    return new Date(istString);
  }

  // Helper: Format Date like "Friday, 4 Dec" or "4 Dec"
  function formatDate(d, includeDay) {
    if (includeDay === undefined) includeDay = true;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = days[d.getDay()];
    const dateNum = d.getDate();
    const monthName = months[d.getMonth()];
    return includeDay ? `${dayName}, ${dateNum} ${monthName}` : `${dateNum} ${monthName}`;
  }

  function formatLocalYmd(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // Calculate working days forward from today, skipping weekends & holidays
  function addWorkingDays(startDate, workingDays) {
    let count = 0;
    let current = new Date(startDate.getTime());

    while (count < workingDays) {
      current.setDate(current.getDate() + 1);
      const dayOfWeek = current.getDay(); // 0 = Sun, 6 = Sat
      const dateStr = formatLocalYmd(current);

      // Skip Sunday (0) and Saturday (6) and Holidays
      if (dayOfWeek !== 0 && dayOfWeek !== 6 && !NATIONAL_HOLIDAYS.includes(dateStr)) {
        count++;
      }
    }
    return current;
  }

  const GravoraDelivery = {
    isValidIndianPin: function(pin) {
      if (!pin) return false;
      const clean = pin.toString().trim();
      return /^[1-9][0-9]{5}$/.test(clean);
    },

    isNagpurPin: function(pin) {
      const clean = (pin || '').toString().trim();
      return NAGPUR_CITY_PINS.has(clean);
    },

    // Lookup Indian postal details with cache & failover
    lookupPostalPin: async function(pin) {
      const clean = (pin || '').toString().trim();
      if (!this.isValidIndianPin(clean)) {
        return { valid: false, error: 'Invalid PIN code. Please enter a valid 6-digit Indian PIN code.' };
      }

      // Check localStorage cache with 7-day expiry
      const cached = localStorage.getItem(CACHE_KEY_PREFIX + clean);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && !parsed.unverified && parsed.cachedAt && (Date.now() - parsed.cachedAt) < PIN_CACHE_TTL_MS) {
            return parsed;
          }
          localStorage.removeItem(CACHE_KEY_PREFIX + clean);
        } catch (e) {}
      }

      // Check embedded Nagpur or Major Hub database
      if (NAGPUR_CITY_PINS.has(clean)) {
        const res = { valid: true, pin: clean, city: 'Nagpur', state: 'Maharashtra', isNagpur: true };
        this.cacheResult(clean, res);
        return res;
      }

      if (KNOWN_PIN_DATABASE[clean]) {
        const kn = KNOWN_PIN_DATABASE[clean];
        const res = { valid: true, pin: clean, city: kn.city, state: kn.state, isNagpur: false };
        this.cacheResult(clean, res);
        return res;
      }

      // Live Postal PIN API lookup (cancel any superseded in-flight request)
      try {
        if (activeFetchController) {
          try { activeFetchController.abort(); } catch (_) {}
        }
        const controller = new AbortController();
        activeFetchController = controller;
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const response = await fetch(`https://api.postalpincode.in/pincode/${clean}`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (activeFetchController === controller) activeFetchController = null;

        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data[0] && data[0].Status === 'Success' && data[0].PostOffice && data[0].PostOffice.length > 0) {
            const po = data[0].PostOffice[0];
            const city = po.District || po.Name || 'India';
            const state = po.State || '';
            const isNagpur = this.isNagpurPin(clean, city);

            const res = {
              valid: true,
              pin: clean,
              city: city,
              state: state,
              isNagpur: isNagpur
            };
            this.cacheResult(clean, res);
            return res;
          } else {
            return {
              valid: false,
              error: `PIN code ${clean} not found in postal network. Please check the digits.`
            };
          }
        }
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { valid: false, aborted: true };
        }
        console.warn('[GravoraDelivery] Postal PIN API failed or timed out:', err);
      }

      // Graceful unverified fallback if API is unreachable (do not cache as verified)
      const isNagpur = this.isNagpurPin(clean);
      return {
        valid: true,
        pin: clean,
        city: isNagpur ? 'Nagpur' : 'India',
        state: isNagpur ? 'Maharashtra' : '',
        isNagpur: isNagpur,
        unverified: true,
        offlineFallback: true
      };
    },

    cacheResult: function(pin, data) {
      try {
        if (!data || data.unverified) return;
        localStorage.setItem(CACHE_KEY_PREFIX + pin, JSON.stringify(Object.assign({}, data, { cachedAt: Date.now() })));
      } catch (e) {}
    },

    calculateEstimate: function(pin, isMadeToOrder, cityHint) {
      const isNagpur = this.isNagpurPin(pin, cityHint || '');
      const known = KNOWN_PIN_DATABASE[(pin || '').trim()];
      return this.calculateDeliveryEstimate({
        isNagpur: isNagpur,
        city: isNagpur ? 'Nagpur' : (known ? known.city : (cityHint || 'India')),
        state: isNagpur ? 'Maharashtra' : (known ? known.state : '')
      }, !!isMadeToOrder);
    },

    // Calculate delivery date ranges and messaging
    calculateDeliveryEstimate: function(pinDetails, isMadeToOrderOrPrepDays) {
      let extraDays = 0;
      let isMadeToOrder = false;
      if (typeof isMadeToOrderOrPrepDays === 'number' && !isNaN(isMadeToOrderOrPrepDays)) {
        extraDays = Math.max(0, Math.floor(isMadeToOrderOrPrepDays));
        isMadeToOrder = extraDays > 0;
      } else {
        isMadeToOrder = Boolean(isMadeToOrderOrPrepDays);
        extraDays = isMadeToOrder ? 1 : 0;
      }
      const today = getKolkataDate();

      if (pinDetails.isNagpur) {
        // Nagpur Local Delivery: 1 Day when ready ("Delivery by Tomorrow") + any extra prep days
        const deliveryDate = new Date(today.getTime());
        deliveryDate.setDate(deliveryDate.getDate() + 1 + (typeof isMadeToOrderOrPrepDays === 'number' ? extraDays : 0));

        const dateStr = formatDate(deliveryDate, true);
        const isTomorrow = (typeof isMadeToOrderOrPrepDays !== 'number' || extraDays === 0);

        return {
          type: 'nagpur',
          isNagpur: true,
          badgeText: 'Fast Local Delivery Available',
          badgeClass: 'delivery-badge-local',
          headline: isTomorrow ? 'Delivery by Tomorrow' : `Nagpur Delivery (${extraDays + 1} Days)`,
          dateDisplay: dateStr,
          timeline: isTomorrow ? '1 Day Delivery' : `${extraDays + 1} Days (incl. prep)`,
          location: `${pinDetails.city || 'Nagpur'}, ${pinDetails.state || 'Maharashtra'}`,
          note: isMadeToOrder
            ? `Crafted & prepared in our Nagpur workshop${extraDays > 0 ? ` (+${extraDays}d prep)` : ''}; fast local Nagpur delivery.`
            : 'Dispatches directly from our Nagpur workshop via fast local delivery.'
        };
      } else {
        // Rest of India: 5–7 Working Days (Excluding Weekends) + prep buffer
        const buffer = extraDays;
        const minDate = addWorkingDays(today, 5 + buffer);
        const maxDate = addWorkingDays(today, 7 + buffer);

        const rangeStr = `${formatDate(minDate, false)} – ${formatDate(maxDate, true)}`;

        return {
          type: 'national',
          isNagpur: false,
          badgeText: 'Pan-India Delivery Available',
          badgeClass: 'delivery-badge-pan-india',
          headline: 'Estimated Delivery in 5–7 Working Days',
          dateDisplay: rangeStr,
          timeline: '5–7 Working Days',
          location: `${pinDetails.city}${pinDetails.state ? ', ' + pinDetails.state : ''}`,
          note: pinDetails.unverified
            ? 'Postal lookup unavailable right now; delivery location & estimate will be confirmed on WhatsApp.'
            : 'Secure pan-India courier with tracking. Exact delivery date & charges confirmed upon WhatsApp order request.',
          unverified: Boolean(pinDetails.unverified)
        };
      }
    },

    saveVerifiedPin: function(pin, estimate) {
      try {
        localStorage.setItem(STORAGE_KEY_PIN, pin);
        localStorage.setItem(STORAGE_KEY_INFO, JSON.stringify(estimate));
      } catch (e) {}
    },

    getSavedPin: function() {
      return localStorage.getItem(STORAGE_KEY_PIN) || '';
    },

    getSavedEstimate: function() {
      try {
        const val = localStorage.getItem(STORAGE_KEY_INFO);
        return val ? JSON.parse(val) : null;
      } catch (e) {
        return null;
      }
    },

    checkPin: function(pin) {
      const cleanPin = (pin || '').toString().trim();
      if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
        return { valid: false, message: 'Please enter a valid 6-digit Indian PIN code.' };
      }
      const isNagpur = NAGPUR_CITY_PINS.has(cleanPin);
      const estimate = this.calculateDeliveryEstimate({ isNagpur: isNagpur, city: isNagpur ? 'Nagpur' : 'India', state: isNagpur ? 'Maharashtra' : '' }, false);
      return {
        valid: true,
        isNagpur: isNagpur,
        message: `PIN ${cleanPin} checked! ${estimate.headline} (${estimate.dateDisplay})`,
        estimate: estimate
      };
    },

    // Attach full UI checker to PDP
    attachPinChecker: function(inputId, buttonId, resultId, isMadeToOrder) {
      const input = document.getElementById(inputId);
      const button = document.getElementById(buttonId);
      const result = document.getElementById(resultId);

      if (!input || !button || !result) return;

      const renderEstimateUI = (estimate, pin) => {
        const isNagpur = estimate.type === 'nagpur';
        const truckIcon = isNagpur ? '⚡🚚' : '📦🚚';

        result.innerHTML = `
          <div class="delivery-status-card ${estimate.badgeClass}">
            <div class="delivery-status-header">
              <span class="delivery-truck-icon">${truckIcon}</span>
              <div class="delivery-status-titles">
                <span class="delivery-headline">${estimate.headline}</span>
                <span class="delivery-date-highlight">${estimate.dateDisplay}</span>
              </div>
            </div>
            <div class="delivery-destination">
              <span>📍 Deliver to: <strong>${estimate.location} (${pin})</strong></span>
              <button type="button" class="btn-change-pin" onclick="GravoraDelivery.resetPinInput('${inputId}', '${resultId}')">Change</button>
            </div>
            <div class="delivery-badge-tag ${estimate.badgeClass}">
              <span>${estimate.badgeText}</span>
            </div>
            <p class="delivery-note-text">${estimate.note}</p>
          </div>
        `;
        result.className = 'pin-result-msg success active';
      };

      let activeLookupSeq = 0;
      const executeCheck = async () => {
        const pinVal = input.value.trim();
        const mySeq = ++activeLookupSeq;

        if (!pinVal) {
          result.innerHTML = '<div class="pin-error-box">Please enter your 6-digit Indian PIN code.</div>';
          result.className = 'pin-result-msg error active';
          return;
        }

        if (!GravoraDelivery.isValidIndianPin(pinVal)) {
          result.innerHTML = '<div class="pin-error-box">Invalid PIN code. Please enter exactly 6 numeric digits.</div>';
          result.className = 'pin-result-msg error active';
          return;
        }

        // Show loading state
        button.disabled = true;
        button.innerHTML = '<span class="pin-spinner"></span> Checking...';
        result.innerHTML = '<div class="pin-checking-box">Verifying delivery availability with postal network...</div>';
        result.className = 'pin-result-msg loading active';

        const lookup = await GravoraDelivery.lookupPostalPin(pinVal);
        if (mySeq !== activeLookupSeq || lookup?.aborted) return; // Discard stale response from earlier PIN
        button.disabled = false;
        button.innerHTML = 'Check';

        if (lookup.valid) {
          const estimate = GravoraDelivery.calculateDeliveryEstimate(lookup, isMadeToOrder);
          if (!lookup.unverified) {
            GravoraDelivery.saveVerifiedPin(pinVal, estimate);
          }
          renderEstimateUI(estimate, pinVal);
        } else {
          result.innerHTML = `<div class="pin-error-box">${lookup.error || 'Delivery not available for this PIN code.'}</div>`;
          result.className = 'pin-result-msg error active';
        }
      };

      button.onclick = (e) => {
        e.preventDefault();
        executeCheck();
      };

      input.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeCheck();
        }
      };

      // Auto-load saved verified PIN if available
      const savedPin = this.getSavedPin();
      const savedEstimate = this.getSavedEstimate();
      if (savedPin) {
        input.value = savedPin;
        if (savedEstimate) {
          renderEstimateUI(savedEstimate, savedPin);
        } else {
          executeCheck();
        }
      }
    },

    resetPinInput: function(inputId, resultId) {
      const input = document.getElementById(inputId);
      const result = document.getElementById(resultId);
      if (input) {
        input.value = '';
        input.focus();
      }
      if (result) {
        result.innerHTML = '';
        result.className = 'pin-result-msg';
      }
      localStorage.removeItem(STORAGE_KEY_PIN);
      localStorage.removeItem(STORAGE_KEY_INFO);
    }
  };

  window.GravoraDelivery = GravoraDelivery;
})(window);
