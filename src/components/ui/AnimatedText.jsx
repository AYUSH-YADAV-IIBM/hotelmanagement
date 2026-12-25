import { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/format';

/**
 * Letter-by-letter animated heading.
 * Groups letters by word so lines wrap cleanly without breaking mid-word.
 */
export function SplitLetters({
  text = '',
  className = '',
  baseDelay = 60,
  stepDelay = 28,
}) {
  const words = text.split(' ');
  let charIndex = 0;

  return (
    <span className={cn('inline', className)} aria-label={text}>
      {words.map((word, wIdx) => {
        const letters = Array.from(word);
        return (
          <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap">
            {letters.map((ch, cIdx) => {
              const delay = baseDelay + charIndex * stepDelay;
              charIndex += 1;
              return (
                <span
                  key={`${wIdx}-${cIdx}`}
                  aria-hidden="true"
                  className="fc-letter inline-block"
                  style={{ animationDelay: `${delay}ms` }}
                >
                  {ch}
                </span>
              );
            })}
            {wIdx < words.length - 1 && (
              <span aria-hidden="true" className="inline-block w-[0.28em]" />
            )}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Word-by-word reveal for taglines and short subtitles.
 */
export function SplitWords({
  text = '',
  className = '',
  baseDelay = 280,
  stepDelay = 95,
}) {
  const words = text.split(' ');

  return (
    <span className={cn('inline', className)} aria-label={text}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          aria-hidden="true"
          className="fc-word inline-block"
          style={{ animationDelay: `${baseDelay + idx * stepDelay}ms` }}
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
}

/**
 * Smooth eased counter triggered once when visible in viewport.
 * Use strictly for genuine values (e.g. established year 1989, actual menu count).
 */
export function AnimatedNumber({ value, prefix = '', suffix = '', duration = 900 }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);
  const ref = useRef(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(target);
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setDisplay(target);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const from = target > 1900 ? target - 36 : 0;

          const tick = (now) => {
            const elapsed = now - start;
            const progress = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(from + (target - from) * eased));
            if (progress < 1) {
              requestAnimationFrame(tick);
            } else {
              setDisplay(target);
            }
          };

          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration]);

  return (
    <span ref={ref}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
