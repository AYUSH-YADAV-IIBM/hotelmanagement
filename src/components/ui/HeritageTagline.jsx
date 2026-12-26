import { cn } from '../../utils/format';

/**
 * Reusable official heritage signature:
 *   Since 1989 — A Taste of Tradition
 * - "Since 1989" highlighted in saffron/gold (#C87932) with subtle hover glow.
 * - Ornamental thin separator.
 * - "A Taste of Tradition" in warm cream (dark bg) or coffee brown (light bg).
 */
export function HeritageTagline({
  dark = false,
  size = 'sm',
  showSeparator = true,
  className = '',
}) {
  const sizes = {
    xs: 'text-[10px] sm:text-[11px]',
    sm: 'text-xs sm:text-sm',
    md: 'text-sm sm:text-base',
    lg: 'text-base sm:text-lg',
  };

  return (
    <span
      className={cn(
        'wh-heritage-group inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug',
        sizes[size] || sizes.sm,
        className
      )}
    >
      <span className="wh-heritage-year font-semibold uppercase tracking-[0.14em]">
        Since 1989
      </span>
      {showSeparator && (
        <span
          aria-hidden="true"
          className="wh-heritage-sep inline-block h-[1px] w-4 rounded-full sm:w-5"
        />
      )}
      <span
        className={cn(
          'font-display italic tracking-normal transition-colors duration-300',
          dark ? 'text-[#F5EBDD]/85' : 'text-[#542D26]/90'
        )}
      >
        A Taste of Tradition
      </span>
    </span>
  );
}
