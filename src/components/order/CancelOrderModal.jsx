import { useState } from 'react';
import { AlertTriangle, X, Loader2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

/**
 * Mandatory-reason cancellation dialog used by Kitchen, Owner, and Super Admin.
 * Never claims an automatic refund — preserves original invoice & audit trail.
 */
export function CancelOrderModal({ order, onClose, onConfirm, submitting = false, error = '' }) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState('');

  if (!order) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = reason.trim();
    if (cleaned.length < 5) {
      setLocalError('Please enter a clear cancellation reason (at least 5 characters).');
      return;
    }
    setLocalError('');
    onConfirm(cleaned);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6">
      <Card className="fc-modal-in w-full max-w-md border-[#B91C1C]/30 bg-white p-6 text-[#292724]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B91C1C]/10 text-[#B91C1C]">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#292724]">
                Cancel Order {order.id}
              </h2>
              <p className="text-xs text-[#6C655B]">
                Reason is mandatory and recorded in audit history.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-[#6C655B] hover:text-[#292724] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {(localError || error) && (
          <div className="mt-4 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/8 p-3 text-xs font-medium text-[#991B1B]">
            {localError || error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="cancel-reason" className="mb-1 block text-xs font-semibold text-[#542D26]">
              Cancellation Reason *
            </label>
            <textarea
              id="cancel-reason"
              rows={3}
              required
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Item out of stock, customer requested cancellation..."
              className="w-full rounded-lg border border-[#542D26]/20 bg-[#F5EBDD]/50 px-3 py-2 text-sm text-[#292724] focus:border-[#B91C1C] focus:outline-none"
            />
          </div>

          <p className="text-[11px] leading-relaxed text-[#6C655B]">
            The original invoice is preserved for records. Refunds are only processed when a live payment gateway is connected and confirmed.
          </p>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={submitting}>
              Keep Order
            </Button>
            <Button
              type="submit"
              variant="dark"
              size="sm"
              disabled={submitting}
              className="bg-[#B91C1C] text-white hover:bg-[#991B1B]"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
