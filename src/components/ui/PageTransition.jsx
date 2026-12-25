import { useLocation } from 'react-router-dom';

/**
 * Subtle fade-and-slide transition keyed by route pathname.
 * Keeps browser back/forward instant with zero blank screens or flickering.
 */
export function PageTransition({ children }) {
  const { pathname } = useLocation();

  return (
    <div key={pathname} className="fc-page-enter">
      {children}
    </div>
  );
}
