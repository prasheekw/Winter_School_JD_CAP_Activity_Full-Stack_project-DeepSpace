import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '../services/authService';
import { registerSessionExpiredHandler } from '../services/apiClient';
import { clearStoredConversations } from './ConversationContext';
import type { UserProfile } from '../types/api';

const POST_LOGIN_REDIRECT_KEY = 'deepspace_post_login_redirect';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (redirectPath?: string) => void;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  consumePostLoginRedirect: () => string | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const profile = await authService.getCurrentUser();
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(null);
    });
    void fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = useCallback((redirectPath?: string) => {
    if (redirectPath && redirectPath.startsWith('/') && redirectPath !== '/login') {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, redirectPath);
    }
    authService.initiateGoogleLogin();
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
      clearStoredConversations();
      setUser(null);
    }
  }, []);

  const consumePostLoginRedirect = useCallback(() => {
    const target = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    if (target) {
      sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
    }
    return target;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      logout,
      refreshAuth: fetchCurrentUser,
      consumePostLoginRedirect,
    }),
    [user, isLoading, login, logout, fetchCurrentUser, consumePostLoginRedirect],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
