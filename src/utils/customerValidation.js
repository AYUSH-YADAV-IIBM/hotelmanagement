/**
 * Customer detail validators for FOODCRAFT ordering flow.
 * Note: Client-side validation is for UX only — the database/RPC MUST
 * independently validate all fields before saving an order.
 */

export function normalizeIndianMobile(raw = '') {
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(raw = '') {
  const normalized = normalizeIndianMobile(raw);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function isValidEmail(raw = '') {
  const trimmed = String(raw).trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 160;
}

export function validateCustomerDetails(details = {}) {
  const errors = {};
  const fullName = String(details.fullName || '').trim();
  const phone = normalizeIndianMobile(details.phone || '');
  const email = String(details.email || '').trim();

  if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name.';
  } else if (fullName.length > 100) {
    errors.fullName = 'Name must be 100 characters or fewer.';
  }

  if (!phone) {
    errors.phone = 'Mobile number is required.';
  } else if (!isValidIndianMobile(phone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }

  if (!email) {
    errors.email = 'Email address is required for your digital bill.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      fullName,
      phone,
      email: email.toLowerCase(),
      marketingConsent: Boolean(details.marketingConsent),
    },
  };
}
