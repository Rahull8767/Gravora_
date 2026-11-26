/**
 * GRAVORA — DELIVERY & PIN CODE SYSTEM
 * Validates Indian 6-digit PIN codes with honest, transparent messaging.
 * Note: Gravora is a static storefront; no fake live courier dates are fabricated.
 */

window.GravoraDelivery = {
  isValidIndianPin: function(pin) {
    if (!pin) return false;
    const cleanPin = pin.toString().trim();
    return /^[1-9][0-9]{5}$/.test(cleanPin);
  },

  checkPin: function(pin, isMadeToOrder) {
    const cleanPin = pin ? pin.toString().trim() : '';

    if (!cleanPin) {
      return {
        valid: false,
        message: 'Please enter a 6-digit Indian PIN code.'
      };
    }

    if (!this.isValidIndianPin(cleanPin)) {
      return {
        valid: false,
        message: 'Invalid PIN code. Please enter a valid 6-digit Indian postal code.'
      };
    }

    // Honest delivery estimation based on handcrafted manufacturing reality
    if (isMadeToOrder) {
      return {
        valid: true,
        pin: cleanPin,
        message: `PIN ${cleanPin} checked! Made-to-order item — preparation takes 2–4 working days. Delivery availability, transit time & exact courier charges will be verified upon your WhatsApp order request.`
      };
    } else {
      return {
        valid: true,
        pin: cleanPin,
        message: `PIN ${cleanPin} checked! Standard dispatch within 1–2 working days. Estimated delivery charges and courier timelines will be confirmed on WhatsApp.`
      };
    }
  },

  attachPinChecker: function(inputId, buttonId, resultId, isMadeToOrder) {
    const input = document.getElementById(inputId);
    const button = document.getElementById(buttonId);
    const result = document.getElementById(resultId);

    if (!input || !button || !result) return;

    const performCheck = () => {
      const pin = input.value;
      const res = this.checkPin(pin, isMadeToOrder);
      
      result.textContent = res.message;
      result.className = 'pin-result-msg ' + (res.valid ? 'success' : 'error');
      
      if (res.valid) {
        sessionStorage.setItem('gravora_last_pin', res.pin);
      }
    };

    button.addEventListener('click', (e) => {
      e.preventDefault();
      performCheck();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        performCheck();
      }
    });

    // Restore last tested pin if present
    const savedPin = sessionStorage.getItem('gravora_last_pin');
    if (savedPin && !input.value) {
      input.value = savedPin;
    }
  }
};
