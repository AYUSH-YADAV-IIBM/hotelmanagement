import { formatCurrency } from './format';

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates and downloads a clean, self-contained HTML invoice file
 * directly from the confirmed order details. Zero external libraries or API calls.
 */
export function downloadDigitalBill({
  restaurantName,
  restaurantAddress,
  orderNumber,
  tableCode,
  createdAt,
  customerName,
  customerEmail,
  customerPhone,
  items = [],
  subtotal = 0,
  discount = 0,
  total = 0,
  isDemo = true,
}) {
  const dateText = createdAt
    ? new Date(createdAt).toLocaleString('en-IN')
    : new Date().toLocaleString('en-IN');

  const rowsHtml = items
    .map((entry) => {
      const name = entry.item?.name || entry.name || 'Item';
      const qty = entry.quantity || entry.qty || 1;
      const lineTotal = entry.total ?? (entry.unitPrice || 0) * qty;
      return `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #eadfd0;">${escapeHtml(name)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #eadfd0;text-align:center;">${Number(qty)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #eadfd0;text-align:right;">${escapeHtml(formatCurrency(Number(lineTotal), 'INR'))}</td>
        </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(orderNumber)} - ${escapeHtml(restaurantName)}</title>
</head>
<body style="font-family:Inter,Arial,sans-serif;background:#F5EBDD;color:#292724;margin:0;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #e4d6c4;border-radius:12px;padding:28px;">
    <h1 style="margin:0;font-size:22px;color:#254638;font-family:'Playfair Display',Georgia,serif;">${escapeHtml(restaurantName)}</h1>
    <p style="margin:4px 0 0;font-size:12px;font-style:italic;color:#C87932;">Since 1989 — A Taste of Tradition</p>
    <p style="margin:4px 0 0;font-size:12px;color:#6C655B;">${escapeHtml(restaurantAddress)}</p>
    ${isDemo ? '<p style="display:inline-block;margin:12px 0 0;padding:3px 10px;border-radius:99px;background:#F5EBDD;color:#8C4E18;font-size:11px;font-weight:600;">Demo Invoice</p>' : ''}
    <hr style="border:none;border-top:1px solid #eadfd0;margin:18px 0;" />
    <table style="width:100%;font-size:13px;border-collapse:collapse;">
      <tr><td><strong>Order No:</strong> ${escapeHtml(orderNumber)}</td><td style="text-align:right;"><strong>Table:</strong> ${escapeHtml(tableCode)}</td></tr>
      <tr><td style="padding-top:4px;"><strong>Date:</strong> ${escapeHtml(dateText)}</td><td style="text-align:right;padding-top:4px;"><strong>Customer:</strong> ${escapeHtml(customerName || '-')}</td></tr>
      ${customerPhone || customerEmail ? `<tr><td colspan="2" style="padding-top:4px;color:#6C655B;font-size:12px;">${escapeHtml(customerPhone || '')}${customerPhone && customerEmail ? ' · ' : ''}${escapeHtml(customerEmail || '')}</td></tr>` : ''}
    </table>
    <table style="width:100%;font-size:13px;border-collapse:collapse;margin-top:20px;">
      <thead>
        <tr style="background:#F5EBDD;text-align:left;">
          <th style="padding:10px 8px;">Item</th>
          <th style="padding:10px 8px;text-align:center;">Qty</th>
          <th style="padding:10px 8px;text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:16px;font-size:13px;">
      <div style="display:flex;justify-content:space-between;padding:4px 0;color:#6C655B;"><span>Subtotal</span><span>${escapeHtml(formatCurrency(Number(subtotal), 'INR'))}</span></div>
      ${Number(discount) > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;color:#254638;"><span>Discount</span><span>-${escapeHtml(formatCurrency(Number(discount), 'INR'))}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;padding:10px 0 0;margin-top:6px;border-top:1px solid #eadfd0;font-size:16px;font-weight:700;"><span>Total</span><span>${escapeHtml(formatCurrency(Number(total), 'INR'))}</span></div>
    </div>
    <p style="margin-top:22px;font-size:11px;color:#6C655B;text-align:center;">Thank you for ordering with ${escapeHtml(restaurantName)} · Since 1989 — A Taste of Tradition.</p>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bill-${String(orderNumber || 'order').replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
