export function formatCurrency(amount, currency = 'INR') {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatMinutesAgo(minutes) {
  if (minutes < 1) return 'Just now';
  if (minutes === 1) return '1m ago';
  return `${minutes}m ago`;
}
