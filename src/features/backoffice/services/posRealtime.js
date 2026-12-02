import { HubConnectionBuilder, HubConnectionState, LogLevel } from "@microsoft/signalr";
import { getApiUrl } from "../../../api/config.js";
import { refreshAccessToken } from "../../../api/client.js";
import { getToken } from "../../../api/token.js";
import { invalidatePosCatalogCache } from "../utils/posCatalogLoad.js";

function isJwtExpiringSoon(token, bufferSeconds = 90) {
  if (!token || typeof token !== "string") return true;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (!payload?.exp) return false;
    return payload.exp * 1000 <= Date.now() + bufferSeconds * 1000;
  } catch {
    return false;
  }
}

async function resolveFreshTokenForHub() {
  const current = getToken();
  if (!current) return "";
  if (isJwtExpiringSoon(current)) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return refreshed;
  }
  return getToken() || "";
}

const DEBOUNCE_MS = 250;
const RETRY_DELAYS = [2000, 5000, 10000, 20000, 30000];
let retryTimer = null;
let retryAttempt = 0;
let refreshTimer = null;

/** @type {import("@microsoft/signalr").HubConnection | null} */
let connection = null;
/** @type {Promise<void> | null} */
let startPromise = null;
/** @type {Map<string, Set<(payload: any) => void>>} */
const topicListeners = new Map();
const pendingTopics = new Map();
/** @type {Set<(connected: boolean) => void>} */
const statusListeners = new Set();

function notifyStatus(connected) {
  for (const cb of statusListeners) {
    try {
      cb(connected);
    } catch {
      // Ignore subscriber errors
    }
  }
}

function emitTopic(topic, payload) {
  const key = String(topic || "").toLowerCase();
  if (!key) return;

  if (key === "catalogo") {
    invalidatePosCatalogCache();
  }

  pendingTopics.set(key, payload);
  if (refreshTimer !== null) return;
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    const callbacks = new Map();
    for (const [topic, update] of pendingTopics) {
      for (const callback of topicListeners.get(topic) ?? []) {
        callbacks.set(callback, update);
      }
    }
    pendingTopics.clear();
    for (const [cb, update] of callbacks) {
      try {
        cb(update);
      } catch {
        // Ignore subscriber errors
      }
    }
  }, DEBOUNCE_MS);

}

function emitAllActiveTopics(reason) {
  const payload = { topics: Array.from(topicListeners.keys()), source: reason, timestampUtc: new Date().toISOString() };
  for (const key of topicListeners.keys()) {
    emitTopic(key, payload);
  }
}

function buildHubUrl() {
  const base = getApiUrl();
  return `${base}/hubs/pos`;
}

export function isPosRealtimeConnected() {
  return connection?.state === HubConnectionState.Connected;
}

function scheduleRetry() {
  if (retryTimer !== null || !topicListeners.size || !getToken() || navigator.onLine === false) return;
  const delay = RETRY_DELAYS[Math.min(retryAttempt++, RETRY_DELAYS.length - 1)];
  retryTimer = setTimeout(() => {
    retryTimer = null;
    ensurePosRealtimeStarted();
  }, delay);
}

function retryOnOnline() {
  clearTimeout(retryTimer);
  retryTimer = null;
  retryAttempt = 1;
  if (isPosRealtimeConnected()) emitAllActiveTopics("signalr:online");
  else ensurePosRealtimeStarted();
}

export function ensurePosRealtimeStarted() {
  if (typeof window === "undefined") return;
  const token = getToken();
  if (!token || !topicListeners.size || navigator.onLine === false) return;

  if (!connection) {
    connection = new HubConnectionBuilder()
      .withUrl(buildHubUrl(), {
        accessTokenFactory: resolveFreshTokenForHub,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 20000])
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on("PosUpdated", (payload) => {
      const topics = Array.isArray(payload?.topics) ? payload.topics : [];
      for (const topic of topics) {
        emitTopic(topic, payload);
      }
    });

    connection.onreconnecting(() => {
      notifyStatus(false);
    });

    connection.onreconnected(() => {
      retryAttempt = 0;
      notifyStatus(true);
      emitAllActiveTopics("signalr:reconnected");
    });

    connection.onclose(() => {
      notifyStatus(false);
      scheduleRetry();
    });
  }

  if (connection.state === HubConnectionState.Disconnected && !startPromise) {
    startPromise = connection
      .start()
      .then(() => {
        const recovering = retryAttempt > 0;
        retryAttempt = 0;
        notifyStatus(true);
        if (recovering) emitAllActiveTopics("signalr:restarted");
      })
      .catch(() => {
        notifyStatus(false);
      })
      .finally(() => {
        startPromise = null;
        if (connection.state === HubConnectionState.Disconnected) scheduleRetry();
      });
  }
}

export function subscribePosRealtime(topics, callback) {
  const list = (Array.isArray(topics) ? topics : [topics])
    .map((t) => String(t || "").toLowerCase())
    .filter(Boolean);

  if (list.length && !topicListeners.size) window.addEventListener("online", retryOnOnline);
  for (const key of list) {
    if (!topicListeners.has(key)) {
      topicListeners.set(key, new Set());
    }
    topicListeners.get(key).add(callback);
  }

  ensurePosRealtimeStarted();

  return () => {
    for (const key of list) {
      const set = topicListeners.get(key);
      if (set) {
        set.delete(callback);
        if (set.size === 0) topicListeners.delete(key);
      }
    }
    if (!topicListeners.size) {
      window.removeEventListener("online", retryOnOnline);
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  };
}

export function stopPosRealtime() {
  clearTimeout(retryTimer);
  retryTimer = null;
  retryAttempt = 0;
  clearTimeout(refreshTimer);
  refreshTimer = null;
  pendingTopics.clear();
  if (connection) {
    const conn = connection;
    connection = null;
    startPromise = null;
    notifyStatus(false);
    conn.stop().catch(() => {});
  }
}

export function subscribePosRealtimeStatus(callback) {
  statusListeners.add(callback);
  try {
    callback(isPosRealtimeConnected());
  } catch {
    // Ignore
  }
  return () => {
    statusListeners.delete(callback);
  };
}
