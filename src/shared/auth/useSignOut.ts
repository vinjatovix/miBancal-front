import { useCallback, useContext, useRef } from 'react';
import { UNSAFE_DataRouterContext } from 'react-router-dom';

import { useSettledNavigate } from '../observability/useReportedNavigate';
import { isPrivateRoute } from './isPrivateRoute';
import { useAuth } from './useAuth';

export function useSignOut(section: string, onSignedOut: () => void) {
  const { logout, isLoggingOut } = useAuth();
  const navigate = useSettledNavigate(section);
  const dataRouter = useContext(UNSAFE_DataRouterContext);
  const isRunningRef = useRef(false);

  const signOut = useCallback(async (): Promise<void> => {
    if (isRunningRef.current) return;
    isRunningRef.current = true;
    await logout(async () => {
      const pathname = dataRouter?.router.state.location.pathname;
      if (pathname && isPrivateRoute(pathname)) await navigate('/');
    });
    isRunningRef.current = false;
    onSignedOut();
  }, [dataRouter, logout, navigate, onSignedOut]);

  return { signOut, isLoggingOut };
}
