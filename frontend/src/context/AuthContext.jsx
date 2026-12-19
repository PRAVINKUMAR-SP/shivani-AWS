import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const AuthContext = createContext({
  user: null,
  token: null,
  loading: false,
  login: async () => {},
  loginWithGoogle: async () => {},
  register: async () => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user_info');
    try {
      Object.keys(sessionStorage).forEach((key) => {
        if (key.startsWith('emp_') || key.startsWith('js_') || key.startsWith('admin_')) {
          sessionStorage.removeItem(key);
        }
      });
    } catch {}
    delete axios.defaults.headers.common['Authorization'];
  }, []);

  const logout = useCallback((reason = 'manual') => {
    clearSession();
    try {
      sessionStorage.setItem('st_logout_toast', reason === 'expired' ? 'expired' : 'manual');
    } catch {}
    window.location.href = '/';
  }, [clearSession]);

  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const reqUrl = error.config?.url || '';
        const status = error.response?.status;
        // Never auto-logout/reload during login/register/reset calls or when unauthenticated
        if (!reqUrl.includes('/api/auth/') && (status === 401 || status === 403) && localStorage.getItem('token')) {
          logout('expired');
        }
        return Promise.reject(error);
      }
    );

    if (token) {
      try {
        const decoded = jwtDecode(token);
        if (decoded.exp * 1000 < Date.now()) {
          clearSession();
        } else {
          let userInfo = {};
          try { userInfo = JSON.parse(localStorage.getItem('user_info')) || {}; } catch { userInfo = {}; }
          setUser({
            email: decoded.sub,
            role: decoded.role,
            id: decoded.id,
            name: userInfo.name,
            companyName: userInfo.companyName
          });
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
      } catch {
        clearSession();
      }
    }
    setLoading(false);

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, [token, clearSession, logout]);

  const persistSession = (data) => {
    setToken(data.token);
    localStorage.setItem('token', data.token);
    setUser({
      email: data.email,
      role: data.role,
      id: data.id,
      name: data.name,
      companyName: data.companyName
    });
    localStorage.setItem('user_info', JSON.stringify({
      name: data.name,
      companyName: data.companyName
    }));
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
  };

  const login = async (email, password, expectedRole) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const res = await axios.post('/api/auth/login', { email: cleanEmail, password });
    const data = res.data;
    if (data?.token) {
      if (expectedRole && data.role !== expectedRole && data.role !== 'ADMIN') {
        return { roleMismatch: true, actualRole: data.role };
      }
      persistSession(data);
    }
    return data;
  };

  const loginWithGoogle = async (googleToken, role, phoneNo, name, companyName, expectedRole) => {
    const res = await axios.post('/api/auth/google', {
      token: googleToken,
      role,
      phoneNo: phoneNo?.trim(),
      name: name?.trim(),
      companyName: companyName?.trim()
    });
    const data = res.data;
    if (data?.token) {
      if (expectedRole && data.role !== expectedRole && data.role !== 'ADMIN') {
        return { roleMismatch: true, actualRole: data.role };
      }
      persistSession(data);
    }
    return data;
  };

  const register = async (name, email, password, role, phoneNo, companyName) => {
    const res = await axios.post('/api/auth/register', {
      name: (name || '').trim(),
      email: (email || '').trim().toLowerCase(),
      password,
      role,
      phoneNo: phoneNo?.trim(),
      companyName: companyName?.trim()
    });
    return res.data;
  };

  const value = { user, token, login, loginWithGoogle, register, logout, loading };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
};
