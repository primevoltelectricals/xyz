import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { api } from "@/lib/api";

const TOKEN_KEY = "pv_token";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try { return typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_KEY) : null; }
    catch (err) { console.warn("Auth hydrate failed:", err); return null; }
  });
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { setUser(null); setLoading(false); return; }
    setLoading(true);
    api.get("/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => { setUser(r.data); })
      .catch(() => {
        try { window.localStorage.removeItem(TOKEN_KEY); } catch (err) { console.warn("Auth clear failed:", err); }
        setToken(null); setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const persist = useCallback((tok, u) => {
    try { window.localStorage.setItem(TOKEN_KEY, tok); } catch (err) { console.warn("Auth persist failed:", err); }
    setToken(tok); setUser(u);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    persist(data.token, data.user);
    return data.user;
  }, [persist]);

  const register = useCallback(async (name, email, password) => {
    const { data } = await api.post("/auth/register", { name, email, password });
    persist(data.token, data.user);
    return data.user;
  }, [persist]);

  const forgotPassword = useCallback(async (email) => (await api.post("/auth/forgot-password", { email })).data, []);
  const resetPassword = useCallback(async (tok, password) => {
    const { data } = await api.post("/auth/reset-password", { token: tok, password });
    persist(data.token, data.user);
    return data.user;
  }, [persist]);

  const logout = useCallback(() => {
    try { window.localStorage.removeItem(TOKEN_KEY); } catch (err) { console.warn("Auth clear failed:", err); }
    setToken(null); setUser(null);
  }, []);

  const authFetch = useCallback((cfg = {}) => ({
    ...cfg,
    headers: { ...(cfg.headers || {}), Authorization: `Bearer ${token}` },
  }), [token]);

  const value = useMemo(() => ({
    token,
    user,
    email: user?.email || null,
    isAuthed: !!token && !!user,
    isAdmin: user?.role === "admin",
    loading,
    login, register, logout, forgotPassword, resetPassword,
    authFetch,
  }), [token, user, loading, login, register, logout, forgotPassword, resetPassword, authFetch]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
