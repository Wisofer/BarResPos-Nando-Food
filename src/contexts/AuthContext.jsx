import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { authApi } from "../api/auth.js";
import { setOnUnauthorized } from "../api/client.js";
import { getToken, setToken, setRefreshToken, getRefreshToken, clearToken } from "../api/token.js";
import { normalizeAuthUser } from "../utils/authUser.js";
import { backofficeApi } from "../features/backoffice/services/backofficeApi.js";
import { stopPosRealtime } from "../features/backoffice/services/posRealtime.js";

async function fetchAndCacheLogo() {
  try {
    const config = await backofficeApi.configuraciones();
    const list = Array.isArray(config) ? config : config?.items || [];
    
    // Cache Logo
    const hasLogo = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "").toLowerCase() === "tickets:logourl");
    const url = hasLogo ? hasLogo.valor || hasLogo.Valor || "" : "";
    if (url) {
      localStorage.setItem("pos_logo_url", url);
    } else {
      localStorage.removeItem("pos_logo_url");
    }
    window.dispatchEvent(new Event("pos_logo_updated"));

    // Cache Company/App Name
    const hasName = list.find(cfg => {
      const k = String(cfg?.clave ?? cfg?.Clave ?? "").toLowerCase();
      return k === "tickets:companyname" || k === "tickets:nombrerestaurante";
    });
    const name = hasName ? hasName.valor || hasName.Valor || "" : "";
    if (name) {
      localStorage.setItem("pos_app_name", name);
    } else {
      localStorage.removeItem("pos_app_name");
    }
    window.dispatchEvent(new Event("pos_app_name_updated"));

    // Cache Address
    const hasAddress = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "").toLowerCase() === "tickets:direccionrestaurante");
    const address = hasAddress ? hasAddress.valor || hasAddress.Valor || "" : "";
    if (address) {
      localStorage.setItem("pos_address", address);
    } else {
      localStorage.removeItem("pos_address");
    }

    // Cache Phone
    const hasPhone = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "").toLowerCase() === "tickets:telefonorestaurante");
    const phone = hasPhone ? hasPhone.valor || hasPhone.Valor || "" : "";
    if (phone) {
      localStorage.setItem("pos_phone", phone);
    } else {
      localStorage.removeItem("pos_phone");
    }

    // Cache Sound preference
    const hasSonidos = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "") === "POS:SonidosNotificacion");
    const sonidosVal = hasSonidos ? (hasSonidos.valor ?? hasSonidos.Valor ?? "true") : "true";
    localStorage.setItem("pos_sonidos_notificacion", sonidosVal !== "false" ? "true" : "false");
  } catch (e) {
    console.error("No se pudo pre-cargar el logo y nombre al iniciar sesión", e);
  }
}

const AuthContext = createContext(null);
const STATIC_USER_KEY = "barrest-static-user";
const isStaticMode = import.meta.env.VITE_STATIC_MODE === "true";

function getStoredStaticUser() {
  try {
    const raw = localStorage.getItem(STATIC_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredStaticUser(user) {
  localStorage.setItem(STATIC_USER_KEY, JSON.stringify(user));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionLoading, setSessionLoading] = useState(false);

  const checkAuth = useCallback(async () => {
    if (isStaticMode) {
      const raw = getStoredStaticUser();
      const normalized = raw ? normalizeAuthUser(raw) || raw : null;
      setUser(normalized);
      setLoading(false);
      return normalized;
    }

    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await authApi.me();
      const normalized = normalizeAuthUser(data);
      if (normalized) {
        setUser(normalized);
        void fetchAndCacheLogo();
        return normalized;
      }
      setUser(null);
      return null;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      stopPosRealtime();
      clearToken();
      setUser(null);
    });
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isStaticMode || user || loading || sessionLoading) return;
    const restoreSession = () => {
      if (getToken()) void checkAuth();
    };
    window.addEventListener("online", restoreSession);
    return () => window.removeEventListener("online", restoreSession);
  }, [checkAuth, loading, sessionLoading, user]);

  const login = useCallback(async (nombreUsuario, contrasena) => {
    setSessionLoading(true);
    try {
      if (isStaticMode) {
        const normalizedName = nombreUsuario?.trim();
        if (!normalizedName || !contrasena) throw new Error("Ingresa usuario y contraseña.");
        const staticUser = normalizeAuthUser({
          id: 1,
          nombreUsuario: normalizedName,
          rol: "admin",
        });
        setStoredStaticUser(staticUser);
        setUser(staticUser);
        return { user: staticUser };
      }

      let data;
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          data = await authApi.login(nombreUsuario, contrasena);
          break;
        } catch (error) {
          if (error.code !== "NETWORK_ERROR" || attempt === 3 || navigator.onLine === false) throw error;
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
      }

      const accessToken = data?.accessToken ?? data?.AccessToken;
      if (!accessToken) throw new Error("El servidor devolvió una respuesta de inicio de sesión incompleta.");

      setToken(accessToken);
      setRefreshToken(data.refreshToken ?? data.RefreshToken);
      const normalized = normalizeAuthUser(data) ?? normalizeAuthUser(await authApi.me());
      if (!normalized) throw new Error("No se pudo verificar el usuario de la sesión.");
      setUser(normalized);
      void fetchAndCacheLogo();
      return data;
    } finally {
      setSessionLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setSessionLoading(true);
    const refreshToken = getRefreshToken();
    try {
      if (!isStaticMode) await authApi.logout(refreshToken);
    } catch { /* ignore logout errors */ }
    stopPosRealtime();
    clearToken();
    localStorage.removeItem(STATIC_USER_KEY);
    setUser(null);
    setSessionLoading(false);
  }, []);

  const value = { user, loading, sessionLoading, login, logout, checkAuth };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
