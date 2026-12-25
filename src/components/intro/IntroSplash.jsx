import { useEffect, useState } from 'react';
import { SkipForward } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { SplitLetters, SplitWords } from '../ui/AnimatedText';

const INTRO_KEY = 'nirmal_intro_seen_v1';

/**
 * Cinematic ~2.6s Warm Heritage opening animation for Nirmal Sweets & Namkeen.
 * - Shows once per browser session (sessionStorage).
 * - Smooth logo crest, 3D serving plate, letter-by-letter brand name,
 *   word-by-word tagline, and refined saffron progress bar.
 * - Includes Skip Intro button and respects prefers-reduced-motion.
 */
export function IntroSplash() {
  const { tenant } = useTenant();
  const [visible, setVisible] = useState(() => {
    try {
      if (typeof window === 'undefined') return false;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      return !sessionStorage.getItem(INTRO_KEY);
    } catch {
      return false;
    }
  });
  const [closing, setClosing] = useState(false);
  const [plateError, setPlateError] = useState(false);

  const dismiss = () => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setClosing(true);
    setTimeout(() => setVisible(false), 520);
  };

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(dismiss, 2650);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#254638] px-6 text-[#F5EBDD] transition-all duration-500 ${
        closing ? 'pointer-events-none scale-[1.03] opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-label={`Welcome to ${tenant.name}`}
    >
      {/* Subtle warm radial saffron ambiance */}
      <div
        aria-hidden="true"
        className="fc-aura pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(200,121,50,0.22) 0%, rgba(37,70,56,0) 58%)',
        }}
      />

      {/* Skip Intro */}
      <button
        type="button"
        onClick={dismiss}
        className="absolute top-5 right-5 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#C87932]/55 bg-white/10 px-4 py-1.5 text-xs font-medium text-[#F5EBDD] backdrop-blur-xs transition-all hover:bg-[#C87932] hover:text-white cursor-pointer"
      >
        Skip Intro
        <SkipForward className="h-3.5 w-3.5" />
      </button>

      {/* Subtle 3D serving plate with saffron rim */}
      <div className="fc-perspective relative z-10">
        <div className="fc-intro-plate relative h-36 w-36 overflow-hidden rounded-full border-4 border-[#C87932] bg-[#F5EBDD] shadow-[0_28px_60px_rgba(0,0,0,0.42)] sm:h-44 sm:w-44">
          {!plateError ? (
            <img
              src="/images/thali-hero.jpg"
              alt="Traditional Indian sweets and snacks serving plate"
              className="h-full w-full object-cover"
              onError={() => setPlateError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#EDE0CE] font-display text-4xl font-semibold text-[#254638]">
              N
            </div>
          )}
        </div>
      </div>

      {/* Heritage Crest & Letter-by-Letter Title */}
      <div className="relative z-10 mt-7 text-center">
        <p className="fc-fade-up text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C87932]">
          {tenant.established}
        </p>

        <h2 className="mt-2.5 max-w-xl font-display text-3xl leading-[1.18] font-semibold tracking-tight text-[#F5EBDD] sm:text-4xl">
          <SplitLetters text={tenant.name} baseDelay={180} stepDelay={28} />
        </h2>

        <p className="mt-2 font-display text-base italic text-[#F5EBDD]/85 sm:text-lg">
          <SplitWords text="A Taste of Tradition" baseDelay={860} stepDelay={105} />
        </p>
      </div>

      {/* Refined saffron progress line */}
      <div
        aria-hidden="true"
        className="relative z-10 mt-8 h-[2px] w-48 overflow-hidden rounded-full bg-white/15 sm:w-60"
      >
        <div className="fc-progress h-full w-full origin-left bg-[#C87932]" />
      </div>
    </div>
  );
}
