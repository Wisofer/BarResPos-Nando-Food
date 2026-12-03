import { getApiUrl } from "./config.js";
import { getToken, getRefreshToken, setToken, setRefreshToken, clearToken } from "./token.js";
import { reportClientError } from "../utils/telemetry.js";

let onUnauthorized = () => {};
let refreshInFlight = null;
const READ_TIMEOUT_MS = 15000;

export function setOnUnauthorized(fn) {
  onUnauthorized = fn;
}

function isAuthPublicRequest(path) {
  return path === "/api/v1/auth/login" || path === "/api/v1/auth/refresh";
}

async function fetchApi(url, config) {
  try {
    return await fetch(url, config);
  } catch (cause) {
    if (cause?.name !== "TimeoutError" && !(cause instanceof TypeError)) throw cause;
    const timedOut = cause.name === "TimeoutError";
    const error = new Error(
      timedOut ? "El servidor tardó demasiado en responder." : "No se pudo conectar con el servidor.",
      { cause },
    );
    error.code = timedOut ? "TIMEOUT" : "NETWORK_ERROR";
    throw error;
  }
}

function unwrapApiResponse(payload) {
  if (!payload || typeof payload !== "object") return payload;
  const hasSuccessLower = Object.prototype.hasOwnProperty.call(payload, "success");
  const hasSuccessUpper = Object.prototype.hasOwnProperty.call(payload, "Success");

  if (hasSuccessLower) {
    if (!payload.success) throw new Error(payload.message || "Error de API");
    return payload.data;
  }

  if (hasSuccessUpper) {
    if (!payload.Success) throw new Error(payload.Message || payload.message || "Error de API");
    return payload.Data;
  }
  return payload;
}

async function runRefreshTokenFlow() {
  if (refreshInFlight) return refreshInFlight;
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  refreshInFlight = (async () => {
    const url = `${getApiUrl()}/api/v1/auth/refresh`;
    const res = await fetchApi(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (res.status === 429 || res.status >= 500) {
      const error = new Error("No se pudo verificar la sesión. Intentá nuevamente.");
      error.status = res.status;
      throw error;
    }
    if (!res.ok) return null;
    let json;
    try {
      json = await res.json();
    } catch {
      return null;
    }
    const data = unwrapApiResponse(json);
    if (!data?.accessToken || getRefreshToken() !== refreshToken) return null;
    setToken(data.accessToken);
    if (data.refreshToken) setRefreshToken(data.refreshToken);
    return data.accessToken;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

async function request(path, options = {}, retryOnUnauthorized = true, withEnvelope = false) {
  const url = `${getApiUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = {
    ...options.headers,
  };
  const isFormData = options.body instanceof FormData;
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }
  const token = getToken();
  const publicAuth = isAuthPublicRequest(path);
  if (!publicAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const config = {
    ...options,
    headers,
  };
  if (options.body !== undefined && options.body !== null && !isFormData) {
    config.body = JSON.stringify(options.body);
  }
  if ((options.method === "GET" || publicAuth) && !config.signal) {
    config.signal = AbortSignal.timeout(READ_TIMEOUT_MS);
  }
  const res = await fetchApi(url, config);
  if (res.status === 401 && !publicAuth && token === getToken()) {
    if (retryOnUnauthorized) {
      const newAccessToken = await runRefreshTokenFlow();
      if (newAccessToken && newAccessToken === getToken()) return request(path, options, false, withEnvelope);
    }
    if (token === getToken()) {
      clearToken();
      onUnauthorized();
    }
  }
  if (!res.ok) {
    const text = await res.text();
    let errMsg = text;
    try {
      const data = JSON.parse(text);
      errMsg =
        data.message ||
        data.Message ||
        data.mensaje ||
        data.Mensaje ||
        data.error ||
        data.Error ||
        data.title ||
        data.Title ||
        (typeof data.errors === "string" ? data.errors : null) ||
        text;
    } catch { /* ignore parse errors */ }
    const fallback = res.status === 401 ? "No autorizado." : `Error HTTP ${res.status}`;
    const finalMsg = typeof errMsg === "string" && errMsg.trim() ? errMsg.trim() : fallback;
    const isTelemetryCall = path.includes("/telemetry/");
    const isCashierPath = /\/(caja|arqueo|cierre|turnos)/i.test(path);
    if (!isTelemetryCall && (res.status >= 500 || (isCashierPath && res.status >= 400))) {
      reportClientError({
        source: isCashierPath ? `CAJA HTTP ${res.status}` : `API HTTP ${res.status}`,
        message: `${options.method || "GET"} ${path}: ${finalMsg}`,
        details: `URL: ${window.location.pathname || "/"} | Dispositivo: ${navigator.userAgent?.slice(0, 120) || ""}`,
      });
    }
    const err = new Error(finalMsg);
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  let json;
  try {
    json = await res.json();
  } catch {
    return null;
  }
  if (withEnvelope) {
    const message =
      json && typeof json === "object"
        ? json.message || json.Message || ""
        : "";
    const data = unwrapApiResponse(json);
    return { data, message: typeof message === "string" ? message : String(message || "") };
  }
  return unwrapApiResponse(json);
}

export async function refreshAccessToken() {
  try {
    return await runRefreshTokenFlow();
  } catch {
    return null;
  }
}

export const api = {
  get: (path) => request(path, { method: "GET" }),
  post: (path, body) => request(path, { method: "POST", body }),
  postWithEnvelope: (path, body) => request(path, { method: "POST", body }, true, true),
  put: (path, body) => request(path, { method: "PUT", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  patchWithEnvelope: (path, body) => request(path, { method: "PATCH", body }, true, true),
  delete: (path) => request(path, { method: "DELETE" }),
};
