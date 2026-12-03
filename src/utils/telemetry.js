import { getApiUrl } from "../api/config.js";

const DEDUP_WINDOW_MS = 60_000;
const recentReports = new Map();

export function reportClientError({ source = "FRONTEND", message = "Error inesperado", details = "" } = {}) {
  try {
    const safeSource = String(source || "FRONTEND").slice(0, 60);
    const safeMessage = String(message || "Error inesperado").slice(0, 500);
    const safeDetails = String(details || "").slice(0, 1200);

    const key = `${safeSource}:${safeMessage}`;
    const now = Date.now();
    if (now - (recentReports.get(key) || 0) < DEDUP_WINDOW_MS) return;
    recentReports.set(key, now);

    if (window.electronAPI?.reportError) {
      window.electronAPI.reportError({
        source: safeSource,
        message: safeMessage,
        details: safeDetails,
      });
      return;
    }

    const url = `${getApiUrl()}/api/v1/telemetry/client-error`;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: safeSource,
        message: safeMessage,
        details: safeDetails,
        path: window.location.pathname || "/",
        userAgent: navigator.userAgent || "",
      }),
      keepalive: true,
      signal: AbortSignal.timeout(4000),
    }).catch(() => {});
  } catch {
    // Nunca romper el flujo del POS al intentar reportar un error
  }
}
