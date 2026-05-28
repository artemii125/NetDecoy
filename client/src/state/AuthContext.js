import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, setUnauthorizedHandler } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("security_user");
    return stored ? JSON.parse(stored) : null;
  });
  const [ready, setReady] = useState(false);

  function applySession(token, nextUser) {
    localStorage.setItem("security_token", token);
    localStorage.setItem("security_user", JSON.stringify(nextUser));
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem("security_token");
    localStorage.removeItem("security_user");
    setUser(null);
  }

  useEffect(() => {
    setUnauthorizedHandler(logout);
    const token = localStorage.getItem("security_token");

    if (!token) {
      setReady(true);
      return;
    }

    api
      .me()
      .then(({ user: freshUser }) => {
        localStorage.setItem("security_user", JSON.stringify(freshUser));
        setUser(freshUser);
      })
      .catch(logout)
      .finally(() => setReady(true));
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      isAuthenticated: Boolean(user),
      canManage: ["admin", "coordinator"].includes(user?.role),
      canDelete: user?.role === "admin",
      login: async (identity, password) => {
        const result = await api.login({ identity, password });
        applySession(result.token, result.user);
      },
      register: async (payload) => {
        const result = await api.register(payload);
        applySession(result.token, result.user);
      },
      logout,
    }),
    [ready, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
