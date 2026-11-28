import { useEffect, useRef, useState } from "react";
import {
  isPosRealtimeConnected,
  subscribePosRealtime,
  subscribePosRealtimeStatus,
} from "../services/posRealtime.js";

/**
 * Suscribe una vista del POS a eventos en tiempo real por SignalR.
 * Devuelve `{ connected }` para ajustar el intervalo de polling de respaldo.
 */
export function usePosRealtime(topics, onUpdate, { enabled = true } = {}) {
  const callbackRef = useRef(onUpdate);
  const [connected, setConnected] = useState(() => isPosRealtimeConnected());

  useEffect(() => {
    callbackRef.current = onUpdate;
  }, [onUpdate]);

  const topicsKey = (Array.isArray(topics) ? topics : [topics]).join(",");

  useEffect(() => {
    const unsubStatus = subscribePosRealtimeStatus(setConnected);
    if (!enabled || !topicsKey) {
      return () => unsubStatus();
    }

    const topicList = topicsKey.split(",").filter(Boolean);
    const unsubTopic = subscribePosRealtime(topicList, (payload) => {
      callbackRef.current?.(payload);
    });

    return () => {
      unsubTopic();
      unsubStatus();
    };
  }, [topicsKey, enabled]);

  return { connected };
}
