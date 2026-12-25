import { useState } from 'react';
import { Camera } from 'lucide-react';

/**
 * Displays a restaurant photograph when present in public/images/nirmal/,
 * or a clean, honest placeholder slot waiting for the user-supplied photo.
 */
export function PhotoSlot({ src, alt, className = '', label, hint }) {
  const [failed, setFailed] = useState(false);

  if (!failed && src) {
    return (
      <img
        src={src}
        alt={alt}
        className={className}
        onError={() => setFailed(true)}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center bg-[#EDE0CE] text-center p-6 ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#292724]/8 text-[#292724]">
        <Camera className="h-6 w-6" />
      </div>
      <p className="mt-3 font-display text-sm font-bold text-[#292724]">
        {label || alt}
      </p>
      {hint && (
        <p className="mt-1 max-w-xs text-xs text-[#6C655B] leading-relaxed">
          {hint}
        </p>
      )}
    </div>
  );
}
