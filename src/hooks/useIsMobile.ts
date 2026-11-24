import { useState, useEffect } from 'react';

const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

function evaluateIsMobile(): boolean {
  if (typeof window === 'undefined') return false;

  const matchesSmallWidth = window.matchMedia(MOBILE_MEDIA_QUERY).matches;
  if (!matchesSmallWidth) return false;

  // On touch devices (smartphones, tablets) or narrow physical screens, small width is definitely mobile
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  const isMobileScreen = typeof window.screen !== 'undefined' && window.screen.width <= 768;
  const isSmallWindow = typeof window.outerWidth === 'number' && window.outerWidth <= 768;

  if (isTouch || isMobileScreen || isSmallWindow) {
    return true;
  }

  // On desktop with mouse/trackpad:
  // If outerWidth is > 900px, the user is on a desktop window that has been zoomed in (e.g. 200% zoom)
  // Keep desktop layout so desktop zoom doesn't suddenly morph into the phone layout
  if (typeof window.outerWidth === 'number' && window.outerWidth > 900) {
    return false;
  }

  return true;
}

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(evaluateIsMobile);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
    const handleUpdate = () => {
      setIsMobile(evaluateIsMobile());
    };

    setIsMobile(evaluateIsMobile());

    mediaQuery.addEventListener('change', handleUpdate);
    window.addEventListener('resize', handleUpdate);

    return () => {
      mediaQuery.removeEventListener('change', handleUpdate);
      window.removeEventListener('resize', handleUpdate);
    };
  }, []);

  return isMobile;
}

