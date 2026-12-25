import { X, Trash2, ShoppingBag, Info, Minus, Plus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { formatCurrency } from '../../utils/format';

export function CartDrawer({ isOpen, onClose, items, tableCode, onUpdateQty, onRemoveItem, onClear }) {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, entry) => sum + entry.total, 0);
  const grandTotal = subtotal;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#292724]/55 backdrop-blur-xs" onClick={onClose}>
      <div
        className="fc-drawer-in flex h-full w-full max-w-md flex-col bg-[#F5EBDD] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#292724]/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#254638]" />
            <div>
              <h3 className="font-display text-lg font-bold text-[#292724]">My Cart</h3>
              <p className="text-xs text-[#6C655B]">Table {tableCode}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#6C655B] hover:bg-[#292724]/10 hover:text-[#292724] cursor-pointer"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#292724]/6 text-[#6C655B]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-4 font-display text-base font-bold text-[#292724]">
                Your cart is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-[#6C655B]">
                Choose an item from the menu to add it to your cart.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((entry) => (
                <div
                  key={entry.cartKey}
                  className="rounded-2xl border border-[#292724]/8 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-sm font-bold text-[#292724]">
                        {entry.quantity}× {entry.item.name}
                      </p>
                      {entry.options.length > 0 && (
                        <p className="mt-1 text-xs text-[#6C655B]">
                          {entry.options.map((o) => o.name).join(' • ')}
                        </p>
                      )}
                      {entry.note && (
                        <p className="mt-1 text-xs italic text-[#254638]">
                          Note: {entry.note}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-sm font-bold text-[#292724]">
                        {formatCurrency(entry.total, 'INR')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {onUpdateQty && (
                          <div className="inline-flex items-center rounded-lg border border-[#292724]/12 bg-[#F5EBDD]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(entry.cartKey, -1)}
                              className="p-1.5 text-[#292724] hover:text-[#254638] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-bold text-[#292724]">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(entry.cartKey, 1)}
                              className="p-1.5 text-[#292724] hover:text-[#254638] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveItem(entry.cartKey)}
                          className="p-1 text-[#6C655B] hover:text-rose-600 cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-[#292724]/10 bg-white px-6 py-5">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[#6C655B]">
              <span>Demo Subtotal</span>
              <span>{formatCurrency(subtotal, 'INR')}</span>
            </div>
            <div className="flex justify-between text-[#6C655B]">
              <span>Taxes</span>
              <span>Added after setup</span>
            </div>
            <div className="flex justify-between border-t border-[#292724]/10 pt-2 font-display text-base font-bold text-[#292724]">
              <span>Demo Total</span>
              <span>{formatCurrency(grandTotal, 'INR')}</span>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#EDE0CE] p-3 text-xs text-[#542D26]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Demo prices only. Online ordering, payments, and WhatsApp updates will turn on after setup.
            </span>
          </div>

          <div className="mt-4 flex gap-2">
            {items.length > 0 && (
              <Button variant="outline" size="md" onClick={onClear}>
                Clear
              </Button>
            )}
            <Button
              variant="accent"
              size="md"
              className="flex-1"
              disabled
            >
              Place Order (Coming Soon)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
