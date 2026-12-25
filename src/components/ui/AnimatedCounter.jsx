import { useEffect, useState } from 'react';

export function AnimatedCounter({ value, duration = 700, prefix = '', suffix = '' }) {
  const numeric = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.-]/g, ''));
  const isAnimatable = Number.isFinite(numeric) && typeof value === 'number';
  const [display, setDisplay] = useState(isAnimatable ? 0 : value);

  useEffect(() => {
    if (!isAnimatable) {
      setDisplay(value);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(numeric);
      return;
    }
    let startTime = null;
    let rafId;
    const step = (ts) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numeric * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, numeric, isAnimatable, duration]);

  if (!isAnimatable) return <>{value}</>;
  return (
    <>
      {prefix}
      {display.toLocaleString('en-IN')}
      {suffix}
    </>
  );
}
