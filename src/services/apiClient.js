/**
 * FOODCRAFT API Client Placeholder
 * Designed for future backend integration (REST / Supabase / Node / FastAPI).
 * Never hardcode API secrets, payment keys, or WhatsApp tokens in client code.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export async function apiRequest(endpoint, options = {}) {
  if (!API_BASE_URL) {
    throw new Error(
      `Backend API is not connected yet. Configure VITE_API_BASE_URL to call "${endpoint}".`
    );
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API request failed (${response.status}): ${response.statusText}`);
  }

  return response.json();
}

export const serviceContracts = {
  payments: {
    status: 'not_connected',
    note: 'Connect Stripe or Razorpay server-side webhook endpoints before enabling live checkout.',
  },
  whatsapp: {
    status: 'not_connected',
    note: 'Connect Meta WhatsApp Business Cloud API via backend outbox worker.',
  },
};
