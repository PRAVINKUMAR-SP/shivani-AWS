import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';
import { apiClient, setAuthHeader } from '../config/api';
import { isSeekerAccessRole, UserRole, UserSession } from '../types/models';
import { clearNativeNotificationSession, syncSessionToNative } from '../utils/notifications';
import { useToast } from './ToastContext';

const TOKEN_KEY = '@shivani_token';
const USER_INFO_KEY = '@shivani_user_info';

interface DecodedJwt {
  sub?: string;
  role?: string;
  id?: number;
  exp?: number;
}

interface LoginResponse {
  token?: string;
  id?: number;
  email?: string;
  name?: string;
  role?: UserRole;
  companyName?: string;
  portalBlocked?: boolean;
  actualRole?: string;
}

interface AuthContextValue {
  user: UserSession | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResponse>;
  register: (params: {
    name: string;
    email: string;
    password: string;
    phoneNo: string;
    location?: string;
    profilePicUrl?: string;
    resumeUrl?: string;
  }) => Promise<string>;
  forgotPassword: (email: string) => Promise<string>;
  updateLocalUser: (patch: Partial<UserSession>) => void;
  logout: (reason?: 'manual' | 'expired') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  loading: true,
  login: async () => ({}),
  register: async () => '',
  forgotPassword: async () => '',
  updateLocalUser: () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const clearSession = useCallback(async () => {
    setUser(null);
    setToken(null);
    setAuthHeader(null);
    clearNativeNotificationSession();
    await Promise.all([
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(USER_INFO_KEY),
    ]).catch(() => {});
  }, []);

  const logout = useCallback(
    async (reason: 'manual' | 'expired' = 'manual') => {
      await clearSession();
      if (reason === 'expired') {
        toast.warning('Session expired. Please sign in again.');
      } else {
        toast.info('Signed out successfully.');
      }
    },
    [clearSession, toast]
  );

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const [storedToken, storedUserRaw] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_INFO_KEY),
        ]);

        if (storedToken) {
          const decoded = jwtDecode<DecodedJwt>(storedToken);
          const isExpired = !decoded.exp || decoded.exp * 1000 < Date.now();
          const role = (decoded.role || 'SEEKER').toUpperCase() as UserRole;

          // Mobile app supports Job Seekers and Admin (who also acts as Seeker); Employers are web-only
          if (isExpired || !isSeekerAccessRole(role)) {
            await clearSession();
          } else {
            let userInfo: Partial<UserSession> = {};
            if (storedUserRaw) {
              try {
                userInfo = JSON.parse(storedUserRaw);
              } catch {
                userInfo = {};
              }
            }
            setAuthHeader(storedToken);
            const restoredUser: UserSession = {
              id: userInfo.id ?? decoded.id,
              email: userInfo.email || decoded.sub || '',
              role,
              name: userInfo.name,
              companyName: userInfo.companyName,
            };
            syncSessionToNative(storedToken, restoredUser);
            if (active) {
              setToken(storedToken);
              setUser(restoredUser);
            }
          }
        }
      } catch {
        await clearSession();
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    const interceptorId = apiClient.interceptors.response.use(
      (res) => res,
      async (err) => {
        const url: string = err?.config?.url || '';
        const status: number | undefined = err?.response?.status;
        if (!url.includes('/api/auth/') && (status === 401 || status === 403)) {
          const currentToken = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
          if (currentToken) {
            await clearSession();
            toast.warning('Session expired. Please sign in again.');
          }
        }
        return Promise.reject(err);
      }
    );

    return () => {
      active = false;
      apiClient.interceptors.response.eject(interceptorId);
    };
  }, [clearSession, toast]);

  const persistSession = async (data: LoginResponse) => {
    if (!data.token || !data.email || !data.role) {
      return;
    }
    setAuthHeader(data.token);
    setToken(data.token);
    const nextUser: UserSession = {
      id: data.id,
      email: data.email,
      role: data.role,
      name: data.name,
      companyName: data.companyName,
    };
    setUser(nextUser);
    syncSessionToNative(data.token, nextUser);
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    await AsyncStorage.setItem(USER_INFO_KEY, JSON.stringify(nextUser));
  };

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResponse> => {
      const cleanEmail = (email || '').trim().toLowerCase();
      const res = await apiClient.post<LoginResponse>('/api/auth/login', {
        email: cleanEmail,
        password,
      });
      const data = res.data;
      if (data?.token) {
        if (!isSeekerAccessRole(data.role)) {
          return { portalBlocked: true, actualRole: data.role };
        }
        await persistSession(data);
      }
      return data;
    },
    []
  );

  const register = useCallback(
    async ({
      name,
      email,
      password,
      phoneNo,
      location,
      profilePicUrl,
      resumeUrl,
    }: {
      name: string;
      email: string;
      password: string;
      phoneNo: string;
      location?: string;
      profilePicUrl?: string;
      resumeUrl?: string;
    }): Promise<string> => {
      const cleanEmail = (email || '').trim().toLowerCase();
      const res = await apiClient.post('/api/auth/register', {
        name: name.trim(),
        email: cleanEmail,
        password,
        role: 'SEEKER',
        phoneNo: phoneNo.trim(),
        location: location?.trim(),
        profilePicUrl: profilePicUrl?.trim(),
        resumeUrl: resumeUrl?.trim(),
      });
      return typeof res.data === 'string' ? res.data : 'User registered successfully!';
    },
    []
  );

  const forgotPassword = useCallback(async (email: string): Promise<string> => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const res = await apiClient.post('/api/auth/forgot-password', { email: cleanEmail });
    return typeof res.data === 'string'
      ? res.data
      : 'If an account exists with that email, a password reset link has been sent.';
  }, []);

  const updateLocalUser = useCallback((patch: Partial<UserSession>) => {
    setUser((prev) => {
      if (!prev) {
        return prev;
      }
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(USER_INFO_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        forgotPassword,
        updateLocalUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
