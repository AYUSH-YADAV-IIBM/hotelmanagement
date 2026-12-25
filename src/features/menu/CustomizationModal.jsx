import { useState, useEffect, useMemo } from 'react';
import { Minus, Plus, Check } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { PhotoSlot } from '../../components/ui/PhotoSlot';
import { formatCurrency } from '../../utils/format';

export function CustomizationModal({ item, isOpen, onClose, onAddToCart }) {
  const [selected, setSelected] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!item) return;
    const defaults = {};
    item.modifierGroups.forEach((group) => {
      defaults[group.id] =
        group.type === 'single' && group.options.length > 0
          ? [group.options[0].id]
          : [];
    });
    setSelected(defaults);
    setQuantity(1);
    setNote('');
  }, [item]);

  const toggleOption = (group, optionId) => {
    setSelected((prev) => {
      const current = prev[group.id] || [];
      if (group.type === 'single') {
        return { ...prev, [group.id]: [optionId] };
      }
      const exists = current.includes(optionId);
      return {
        ...prev,
        [group.id]: exists
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      };
    });
  };

  const { unitPrice, chosenOptions } = useMemo(() => {
    if (!item) return { unitPrice: 0, chosenOptions: [] };
    let delta = 0;
    const options = [];
    item.modifierGroups.forEach((group) => {
      const ids = selected[group.id] || [];
      group.options.forEach((opt) => {
        if (ids.includes(opt.id)) {
          delta += opt.delta;
          options.push({ id: opt.id, group: group.name, name: opt.name, delta: opt.delta });
        }
      });
    });
    return {
      unitPrice: Math.max(0, item.price + delta),
      chosenOptions: options,
    };
  }, [item, selected]);

  if (!item) return null;

  const handleAdd = () => {
    const trimmedNote = note.trim();
    const normalizedSelected = Object.keys(selected)
      .sort()
      .reduce((acc, key) => {
        acc[key] = [...(selected[key] || [])].sort();
        return acc;
      }, {});
    onAddToCart({
      cartKey: `${item.id}-${JSON.stringify(normalizedSelected)}-${trimmedNote}`,
      item,
      quantity,
      note: trimmedNote,
      options: chosenOptions,
      unitPrice,
      total: unitPrice * quantity,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item.name}
      subtitle={`${formatCurrency(item.price, 'INR')} ${item.unitLabel ? `• ${item.unitLabel}` : ''} • ${item.prepMinutes} min prep`}
    >
      <div className="space-y-6">
        <div className="overflow-hidden rounded-2xl">
          <PhotoSlot
            src={item.image}
            alt={item.name}
            className="h-44 w-full object-cover"
            label={item.name}
            hint="Sample demo item"
          />
        </div>

        <p className="text-sm leading-relaxed text-[#6C655B]">
          {item.description}
        </p>

        {item.modifierGroups.map((group) => {
          const picked = selected[group.id] || [];
          return (
            <div key={group.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-[#292724]">
                  {group.name}
                </h4>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6C655B]">
                  {group.required ? 'Required' : 'Optional'} •{' '}
                  {group.type === 'single' ? 'Choose 1' : 'Choose any'}
                </span>
              </div>

              <div className="space-y-2">
                {group.options.map((opt) => {
                  const active = picked.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleOption(group, opt.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition cursor-pointer ${
                        active
                          ? 'border-[#254638] bg-[#EDE0CE] text-[#292724]'
                          : 'border-[#292724]/12 bg-white text-[#292724] hover:border-[#292724]/30'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            active
                              ? 'border-[#254638] bg-[#254638] text-white'
                              : 'border-[#292724]/25'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                        {opt.name}
                      </span>
                      <span className="text-xs font-semibold text-[#6C655B]">
                        {opt.delta === 0
                          ? 'Included'
                          : opt.delta > 0
                          ? `+${formatCurrency(opt.delta, 'INR')}`
                          : formatCurrency(opt.delta, 'INR')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div>
          <label
            htmlFor="kitchen-note"
            className="mb-1.5 block font-display text-sm font-bold text-[#292724]"
          >
            Special Kitchen Instructions
          </label>
          <textarea
            id="kitchen-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Allergies, sauce on the side, extra crispy..."
            className="w-full rounded-xl border border-[#292724]/15 bg-white px-3.5 py-2.5 text-sm text-[#292724] placeholder:text-[#6C655B]/60 focus:border-[#254638] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#292724]/10 pt-5">
          <div className="inline-flex items-center gap-3 rounded-xl border border-[#292724]/15 bg-white p-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#292724] hover:bg-[#292724]/5 cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-sm font-bold text-[#292724]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#292724] hover:bg-[#292724]/5 cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <Button variant="accent" size="md" onClick={handleAdd} className="flex-1 sm:flex-none">
            Add to Cart • {formatCurrency(unitPrice * quantity, 'INR')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
