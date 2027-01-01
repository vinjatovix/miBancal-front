import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { applyPageTexts, routePageTexts } from './pageTexts';

export function usePageMetadata(): void {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    applyPageTexts(routePageTexts(pathname));
  }, [pathname]);
}
