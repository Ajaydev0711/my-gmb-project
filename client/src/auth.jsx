import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, getTheme } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { document.documentElement.dataset.theme = getTheme(); }, []);

  useEffect(() => {
    (async () => {
      if (getToken()) { try { const { user } = await api('/auth/me'); setUser(user); } catch { setToken(null); } }
      setLoading(false);
    })();
  }, []);

  const login = async (email, password) => { const { token, user } = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); setToken(token); setUser(user); return user; };
  const register = async (email, name, password) => { const { token, user } = await api('/auth/register', { method: 'POST', body: JSON.stringify({ email, name, password }) }); setToken(token); setUser(user); return user; };
  const logout = () => { setToken(null); setUser(null); };
  const refresh = async () => { try { const { user } = await api('/auth/me'); setUser(user); } catch {} };

  return <Ctx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}
