import { ShieldCheck } from 'lucide-react';

const SESSION_KEY = 'foodcraft_customer_details_v1';

export function loadSavedCustomerDetails() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveCustomerDetailsSession(details) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(details));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Reusable mobile-friendly customer details form shown before Place Order.
 * - Full name, Indian 10-digit mobile number, and email are mandatory.
 * - Marketing consent is optional and UNCHECKED by default.
 */
export function CustomerDetailsForm({ value, onChange, errors = {} }) {
  const update = (field, nextVal) => {
    const next = { ...value, [field]: nextVal };
    onChange(next);
    saveCustomerDetailsSession(next);
  };

  return (
    <div className="space-y-3.5 rounded-xl border border-[#542D26]/12 bg-[#F5EBDD]/55 p-4">
      <div>
        <h3 className="font-display text-base font-semibold text-[#292724]">
          Customer Details
        </h3>
        <p className="text-xs text-[#6C655B]">
          Required to confirm your order and share your digital bill.
        </p>
      </div>

      <div>
        <label htmlFor="cust-name" className="mb-1 block text-xs font-semibold text-[#542D26]">
          Full Name *
        </label>
        <input
          id="cust-name"
          type="text"
          autoComplete="name"
          value={value.fullName}
          onChange={(e) => update('fullName', e.target.value)}
          placeholder="Enter your full name"
          className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#292724] focus:outline-none ${
            errors.fullName ? 'border-[#B91C1C]' : 'border-[#542D26]/20 focus:border-[#254638]'
          }`}
        />
        {errors.fullName && (
          <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.fullName}</p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="cust-phone" className="mb-1 block text-xs font-semibold text-[#542D26]">
            Mobile Number *
          </label>
          <input
            id="cust-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            value={value.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="10-digit Indian number"
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#292724] focus:outline-none ${
              errors.phone ? 'border-[#B91C1C]' : 'border-[#542D26]/20 focus:border-[#254638]'
            }`}
          />
          {errors.phone && (
            <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.phone}</p>
          )}
        </div>

        <div>
          <label htmlFor="cust-email" className="mb-1 block text-xs font-semibold text-[#542D26]">
            Email Address *
          </label>
          <input
            id="cust-email"
            type="email"
            autoComplete="email"
            value={value.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="you@example.com"
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#292724] focus:outline-none ${
              errors.email ? 'border-[#B91C1C]' : 'border-[#542D26]/20 focus:border-[#254638]'
            }`}
          />
          {errors.email && (
            <p className="mt-1 text-xs font-medium text-[#991B1B]">{errors.email}</p>
          )}
        </div>
      </div>

      <label className="flex items-start gap-2.5 pt-1 text-xs text-[#542D26] cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(value.marketingConsent)}
          onChange={(e) => update('marketingConsent', e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#254638]"
        />
        <span>
          Optional: Send me special offers and updates. You can withdraw this anytime. (Order updates and digital bills are sent separately.)
        </span>
      </label>

      <p className="flex items-start gap-1.5 text-[11px] text-[#6C655B]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#254638]" />
        <span>
          Your details are used only by this restaurant for your order and digital bill, never shared across other restaurants.
        </span>
      </p>
    </div>
  );
}
