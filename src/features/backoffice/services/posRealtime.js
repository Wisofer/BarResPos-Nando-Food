import { HubConnectionBuilder, HubConnectionState, LogLevel } from "@microsoft/signalr";
import { getApiUrl } from "../../../api/config.js";
import { getToken } from "../../../api/token.js";
import { invalidatePosCatalogCache } from "../utils/posCatalogLoad.js";

const DEBOUNCE_MS = 250;

/** @type {import("@microsoft/signalr").HubConnection | null} */
let connection = null;
/** @type {Promise<void> | null} */
let startPromise = null;
/** @type {Map<string, Set<(payload: any) => void>>} */
const topicListeners = new Map();
/** @type {Map<string, ReturnType<typeof setTimeout>>} */
const topicTimers = new Map();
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

  const prevTimer = topicTimers.get(key);
  if (prevTimer) clearTimeout(prevTimer);

  const timer = setTimeout(() => {
    topicTimers.delete(key);
    const set = topicListeners.get(key);
    if (!set || set.size === 0) return;
    for (const cb of set) {
      try {
        cb(payload);
      } catch {
        // Ignore subscriber errors
      }
    }
  }, DEBOUNCE_MS);

  topicTimers.set(key, timer);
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

export function ensurePosRealtimeStarted() {
  if (typeof window === "undefined") return;
  const token = getToken();
  if (!token) return;

  if (!connection) {
    connection = new HubConnectionBuilder()
      .withUrl(buildHubUrl(), {
        accessTokenFactory: () => getToken() || "",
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
      notifyStatus(true);
      emitAllActiveTopics("signalr:reconnected");
    });

    connection.onclose(() => {
      notifyStatus(false);
    });
  }

  if (connection.state === HubConnectionState.Disconnected && !startPromise) {
    startPromise = connection
      .start()
      .then(() => {
        notifyStatus(true);
      })
      .catch(() => {
        notifyStatus(false);
      })
      .finally(() => {
        startPromise = null;
      });
  }
}

export function subscribePosRealtime(topics, callback) {
  const list = (Array.isArray(topics) ? topics : [topics])
    .map((t) => String(t || "").toLowerCase())
    .filter(Boolean);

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
  };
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
