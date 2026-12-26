import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react';
import { QueryClientContext, type QueryClient } from '@tanstack/react-query';

import { t } from '../../i18n/core/t';
import * as authService from '../../services/auth.service';
import {
  USER_ROLES,
  type ActivateAccountData,
  type AuthenticateWithGithubData,
  type AuthenticateWithGoogleData,
  type AuthSession,
  type ForgotPasswordData,
  type LoginCredentials,
  type RegisterData,
  type ResetPasswordData,
  type UpdatePasswordData
} from '../../types/auth';
import { TOAST_VARIANTS } from '../toast/toastStore';
import { toastActions } from '../toast/useToast';
import { AuthContext, type AuthContextValue } from './authContextDef';
import { hasCatalogEditorRole } from './roleUtils';
import {
  buildSessionFromToken,
  clearStoredToken,
  getInitialSession,
  isSameSession,
  setStoredToken,
  subscribeToSessionPurge
} from './session';
import {
  broadcastSessionLogin,
  broadcastSessionLogout,
  SESSION_SYNC_MESSAGES,
  subscribeToSessionSync
} from './sessionSync';
import { useLogout } from './useLogout';
import { useSessionRenewal } from './useSessionRenewal';

interface AuthProviderProps {
  readonly children: ReactNode;
  readonly queryClient?: QueryClient;
}

export function AuthProvider({
  children,
  queryClient: explicitClient
}: AuthProviderProps) {
  const contextClient = useContext(QueryClientContext);
  const queryClient = explicitClient ?? contextClient;
  const [session, setSession] = useState<AuthSession | null>(getInitialSession);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const sessionRef = useRef(session);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const resetQueries = useCallback(() => {
    void queryClient?.cancelQueries();
    queryClient?.clear();
  }, [queryClient]);

  const endSession = useCallback(() => {
    clearStoredToken();
    broadcastSessionLogout();
    resetQueries();
    setSession(null);
  }, [resetQueries]);

  const { logout, isLoggingOut, isLoggingOutRef } = useLogout(endSession);

  const clearSession = useCallback(() => {
    if (!isLoggingOutRef.current) endSession();
  }, [endSession, isLoggingOutRef]);

  const commitSession = useCallback(
    (token: string) => {
      const nextSession = buildSessionFromToken(token);
      if (!nextSession) {
        clearStoredToken();
        broadcastSessionLogout();
        throw new Error('Invalid session token');
      }
      setStoredToken(token);
      broadcastSessionLogin(token);
      resetQueries();
      setSession(nextSession);
    },
    [resetQueries]
  );

  const withLoading = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      setIsLoading(true);
      try {
        return await action();
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const login = useCallback(
    (credentials: LoginCredentials) =>
      withLoading(async () => {
        const response = await authService.login(credentials);
        commitSession(response.token);
      }),
    [commitSession, withLoading]
  );

  const googleLogin = useCallback(
    (data: AuthenticateWithGoogleData) =>
      withLoading(async () => {
        const response = await authService.authenticateWithGoogle(data);
        commitSession(response.token);
      }),
    [commitSession, withLoading]
  );

  const githubLogin = useCallback(
    (data: AuthenticateWithGithubData) =>
      withLoading(async () => {
        const response = await authService.authenticateWithGithub(data);
        commitSession(response.token);
      }),
    [commitSession, withLoading]
  );

  const register = useCallback(
    (data: RegisterData) => withLoading(() => authService.register(data)),
    [withLoading]
  );
  const activate = useCallback(
    (data: ActivateAccountData) =>
      withLoading(() => authService.activate(data)),
    [withLoading]
  );
  const forgotPassword = useCallback(
    (data: ForgotPasswordData) =>
      withLoading(() => authService.forgotPassword(data)),
    [withLoading]
  );
  const resetPassword = useCallback(
    (data: ResetPasswordData) =>
      withLoading(() => authService.resetPassword(data)),
    [withLoading]
  );
  const updatePassword = useCallback(
    (data: UpdatePasswordData) =>
      withLoading(async () => {
        await authService.updatePassword(data);
      }),
    [withLoading]
  );

  useEffect(() => subscribeToSessionPurge(clearSession), [clearSession]);

  useEffect(() => {
    return subscribeToSessionSync((message) => {
      if (message.type === SESSION_SYNC_MESSAGES.logout) {
        if (isLoggingOutRef.current) return;
        clearStoredToken();
        resetQueries();
        if (sessionRef.current !== null) {
          toastActions.showToast({
            message: t('auth.session_closed_in_other_tab'),
            variant: TOAST_VARIANTS.warning
          });
        }
        setSession(null);
        return;
      }
      const currentToken = sessionRef.current?.token;
      if (
        message.type === SESSION_SYNC_MESSAGES.refresh &&
        !(currentToken && isSameSession(currentToken, message.token))
      ) {
        return;
      }
      const nextSession = buildSessionFromToken(message.token);
      if (nextSession) {
        setStoredToken(message.token);
        if (message.type === SESSION_SYNC_MESSAGES.login) resetQueries();
        setSession(nextSession);
      } else {
        clearStoredToken();
        setSession(null);
      }
    });
  }, [isLoggingOutRef, resetQueries]);

  useSessionRenewal(session, setSession, clearSession);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: session !== null,
      isAdmin: session?.user.roles.includes(USER_ROLES.admin) ?? false,
      isEditor: hasCatalogEditorRole(session?.user ?? null),
      isLoading,
      isLoggingOut,
      login,
      register,
      activate,
      googleLogin,
      githubLogin,
      forgotPassword,
      resetPassword,
      updatePassword,
      logout,
      clearSession
    }),
    [
      session,
      isLoading,
      isLoggingOut,
      login,
      register,
      activate,
      googleLogin,
      githubLogin,
      forgotPassword,
      resetPassword,
      updatePassword,
      logout,
      clearSession
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
