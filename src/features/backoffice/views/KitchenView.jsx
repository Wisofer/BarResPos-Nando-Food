import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ChefHat, RefreshCw, Search, History, LayoutGrid, Clock } from "lucide-react";
import { backofficeApi } from "../services/backofficeApi.js";
import { usePosRealtime } from "../hooks/usePosRealtime.js";
import { BackofficeListSkeletonLoading } from "../components/Skeletons.jsx";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import { opcionesResumenSoloTextoOpcion } from "../utils/productoOpciones.js";

const resolveMesaNombre = (o) => {
  const mesaRaw = o?.mesa ?? o?.Mesa ?? o?.mesaNombre;
  const origen = o?.origenPedido ?? o?.OrigenPedido;
  
  if (origen && origen.toLowerCase() === "delivery") {
    return "Delivery 🛵";
  }
  if (origen && origen.toLowerCase() === "para llevar") {
    return "Para Llevar 🛍️";
  }
  if (!mesaRaw || mesaRaw === "S/M") {
    return origen || "S/M";
  }
  return mesaRaw;
};

const getKdsCards = (orders) => {
  const cards = [];
  orders.forEach((o) => {
    const orderId = o?.id ?? o?.Id;
    const allItems = Array.isArray(o?.items ?? o?.Items) ? (o?.items ?? o?.Items) : [];

    const batches = {};
    allItems.forEach((item) => {
      const rawTime = item?.fechaEnvioCocina ?? item?.FechaEnvioCocina ?? o?.fechaCreacion ?? o?.FechaCreacion ?? "unknown";
      const batchKey = typeof rawTime === "string" ? rawTime : new Date(rawTime).toISOString();
      if (!batches[batchKey]) batches[batchKey] = [];
      batches[batchKey].push(item);
    });

    Object.entries(batches).forEach(([batchKey, batchItems]) => {
      const activeItems = batchItems.filter((it) => {
        const est = it?.estado ?? it?.Estado ?? "Pendiente";
        return est === "Pendiente" || est === "En Preparación";
      });

      const readyItems = batchItems.filter((it) => {
        const est = it?.estado ?? it?.Estado ?? "Pendiente";
        return est === "Listo";
      });

      if (activeItems.length > 0) {
        cards.push({
          id: `${orderId}-preparar-${batchKey}`,
          orderId,
          numero: o?.numero ?? o?.Numero ?? `#${orderId}`,
          mesa: resolveMesaNombre(o),
          mesaOrigen: o?.mesaOrigen ?? o?.MesaOrigen ?? null,
          mesero: o?.mesero ?? o?.Mesero ?? "",
          fechaCreacion: batchKey !== "unknown" ? batchKey : o?.fechaCreacion ?? o?.FechaCreacion,
          estadoCocina: "En Preparación",
          items: activeItems,
          originalOrder: o
        });
      }

      if (readyItems.length > 0) {
        cards.push({
          id: `${orderId}-listo-${batchKey}`,
          orderId,
          numero: o?.numero ?? o?.Numero ?? `#${orderId}`,
          mesa: resolveMesaNombre(o),
          mesaOrigen: o?.mesaOrigen ?? o?.MesaOrigen ?? null,
          mesero: o?.mesero ?? o?.Mesero ?? "",
          fechaCreacion: batchKey !== "unknown" ? batchKey : o?.fechaCreacion ?? o?.FechaCreacion,
          estadoCocina: "Listo",
          items: readyItems,
          originalOrder: o
        });
      }
    });
  });
  cards.sort((a, b) => new Date(a.fechaCreacion).getTime() - new Date(b.fechaCreacion).getTime());
  return cards;
};

function nextState(state) {
  if (state === "Pendiente") return "En Preparación";
  if (state === "En Preparación") return "Listo";
  if (state === "Listo") return "Entregado";
  return null;
}

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("es-NI", { dateStyle: "short", timeStyle: "short" });
}

function useElapsedMinutes(date) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!date) return;
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return;
    const calculate = () => {
      const diffMs = Date.now() - d.getTime();
      setElapsed(Math.max(0, Math.floor(diffMs / 60000)));
    };
    calculate();
    const interval = setInterval(calculate, 15000);
    return () => clearInterval(interval);
  }, [date]);

  return elapsed;
}

function ticketHeaderTheme(state, elapsed) {
  if (state === "Listo") {
    return {
      bar: "bg-emerald-500 text-white",
      sub: "text-emerald-50/90",
      timer: "bg-white/20 text-white",
    };
  }
  if (elapsed >= 15) {
    return {
      bar: "bg-rose-500 text-white",
      sub: "text-rose-50/90",
      timer: "bg-white/20 text-white",
    };
  }
  if (elapsed >= 10) {
    return {
      bar: "bg-amber-300 text-amber-950",
      sub: "text-amber-900/80",
      timer: "bg-amber-950/10 text-amber-950",
    };
  }
  return {
    bar: "bg-indigo-50/90 text-slate-900 border-b border-indigo-100",
    sub: "text-slate-500",
    timer: "bg-white text-indigo-700 ring-1 ring-indigo-200/70",
  };
}

function KitchenTicketCard({
  card: c,
  isBusy,
  onToggleItem,
  onPatchState,
}) {
  const elapsed = useElapsedMinutes(c.fechaCreacion);
  const current = c.estadoCocina;
  const next = nextState(current);
  const theme = ticketHeaderTheme(current, elapsed);

  return (
    <article
      className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden select-none transition-all duration-200 hover:shadow-md ${
        isBusy ? "opacity-50 pointer-events-none" : ""
      }`}
    >
      {/* Banda superior de color por urgencia / estado (estilo Main Kitchen) */}
      <div className={`px-4 py-3 ${theme.bar}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight leading-tight truncate">
              {c.mesa}
            </p>
            <p className={`mt-0.5 text-[11px] font-medium truncate ${theme.sub}`}>
              {c.numero}
              {c.mesero ? ` · ${c.mesero}` : ""}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums ${theme.timer}`}
          >
            {elapsed} min
          </span>
        </div>
        {c.mesaOrigen && c.mesaOrigen !== c.mesa && (
          <p className={`mt-1 text-[11px] font-semibold ${theme.sub}`}>
            De: {c.mesaOrigen}
          </p>
        )}
      </div>

      {/* Lista limpia de platillos sin cajas anidadas */}
      <ul className="flex-1 divide-y divide-slate-100 px-4 py-1">
        {c.items.map((it, idx) => {
          const itemId = it?.Id ?? it?.id ?? `${c.id}-${idx}`;
          const qty = Number(it?.Cantidad ?? it?.cantidad ?? 0);
          const producto = it?.Producto ?? it?.producto ?? "Producto";
          const opts = opcionesResumenSoloTextoOpcion(it?.opcionesResumen ?? it?.OpcionesResumen ?? "");
          const notas = it?.Notas ?? it?.notas ?? "";
          const isChecked = (it?.Estado ?? it?.estado ?? "") === "Listo";

          return (
            <li
              key={itemId}
              onClick={(e) => onToggleItem(c, it, e)}
              className="flex items-start justify-between gap-2.5 py-3 cursor-pointer transition-colors hover:bg-slate-50/70 -mx-2 px-2 rounded-lg"
            >
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold leading-snug ${isChecked ? "text-slate-400 line-through" : "text-slate-900"}`}>
                  {qty > 0 && (
                    <span className={`font-extrabold mr-2 tabular-nums ${isChecked ? "text-emerald-500" : "text-slate-900"}`}>
                      {qty}×
                    </span>
                  )}
                  {producto}
                </p>
                {opts && (
                  <p className={`mt-0.5 pl-6 text-xs font-medium ${isChecked ? "text-slate-400 line-through" : "text-sky-600"}`}>
                    {opts}
                  </p>
                )}
                {notas && (
                  <p className="mt-1.5 ml-6 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/70">
                    Nota: {notas}
                  </p>
                )}
              </div>
              {isChecked && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              )}
            </li>
          );
        })}
      </ul>

      {/* Botón de acción inferior */}
      {next && (
        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={() => onPatchState(c)}
            disabled={isBusy}
            className={`w-full min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 cursor-pointer ${
              current === "Listo"
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {current === "Pendiente" && <ChefHat className="h-4 w-4" />}
            {current === "En Preparación" && <CheckCircle2 className="h-4 w-4" />}
            {current === "Listo" && (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
            {isBusy ? "Procesando..." : `Marcar ${next}`}
          </button>
        </div>
      )}
    </article>
  );
}

export function KitchenView() {
  const snackbar = useSnackbar();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("live");
  const _now = new Date();
  const todayStr = `${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, "0")}-${String(_now.getDate()).padStart(2, "0")}`;
  const [desde, setDesde] = useState(todayStr);
  const [hasta, setHasta] = useState(todayStr);

  const isMounted = useRef(true);
  const fetchSeqRef = useRef(0);
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const toggleItemCheck = async (order, item, e) => {
    e.stopPropagation();
    const orderId = order?.orderId ?? order?.id ?? order?.Id;
    const itemId = item?.id ?? item?.Id;
    if (!orderId || !itemId) return;
    const currentItemState = item?.Estado ?? item?.estado ?? "Pendiente";
    const nextStateVal = currentItemState === "Listo" ? "En Preparación" : "Listo";
    try {
      await backofficeApi.cocinaItemEstado(itemId, nextStateVal);
      await loadKitchen();
    } catch (err) {
      snackbar.error(err.message || "Error al cambiar estado del producto.");
    }
  };

  const loadKitchen = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    try {
      const params = {};
      if (mode === "history") {
        if (desde) params.desde = `${desde}T00:00:00`;
        if (hasta) params.hasta = `${hasta}T23:59:59`;
      }
      const data = await backofficeApi.cocinaOrdenes(Object.keys(params).length > 0 ? params : undefined);
      if (seq !== fetchSeqRef.current) return;
      const items = Array.isArray(data) ? data : data?.items || [];
      if (isMounted.current) {
        setOrders(items);
        setError("");
      }
    } catch (err) {
      if (seq !== fetchSeqRef.current) return;
      if (isMounted.current) setError(err.message || "No se pudo cargar cocina.");
    } finally {
      if (seq === fetchSeqRef.current && isMounted.current) setLoading(false);
    }
  }, [mode, desde, hasta]);

  const { connected: realtimeConnected } = usePosRealtime("cocina", () => {
    if (mode === "live") {
      loadKitchen().catch(() => {});
    }
  });

  useEffect(() => {
    loadKitchen().catch(() => {});
  }, [loadKitchen]);

  useEffect(() => {
    if (mode !== "live") return;
    const handleVisibilityChange = () => {
      if (!document.hidden && navigator.onLine !== false) {
        loadKitchen().catch(() => {});
      }
    };
    const timer = setInterval(handleVisibilityChange, realtimeConnected ? 30000 : 3000);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(timer);
    };
  }, [loadKitchen, mode, realtimeConnected]);

  const patchState = async (card) => {
    const orderId = card?.orderId;
    const current = card?.estadoCocina;
    const next = nextState(current);
    if (!orderId || !next) return;
    setBusyId(card.id);
    setError("");
    try {
      if (current === "En Preparación") {
        const batchItems = card.items.map(item => ({ id: item.id ?? item.Id, estado: "Listo" }));
        await backofficeApi.cocinaItemsEstado(batchItems);
        snackbar.success(`Comanda de ${card.mesa} marcada como lista`);
      } else if (current === "Listo") {
        const batchItems = card.items.map(item => ({ id: item.id ?? item.Id, estado: "Entregado" }));
        await backofficeApi.cocinaItemsEstado(batchItems);
        snackbar.success(`Comanda de ${card.mesa} entregada`);
      }
      await loadKitchen();
    } catch (err) {
      const msg = err?.message || "No se pudo actualizar estado.";
      if (isMounted.current) snackbar.error(msg);
    } finally {
      if (isMounted.current) setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      const state = o?.estadoCocina ?? o?.EstadoCocina ?? "Pendiente";
      const estado = (o?.estado ?? o?.Estado ?? "").toLowerCase();
      // Historial: muestra órdenes entregadas o ya pagadas (delivery paga sin pasar por "Entregado")
      if (mode === "history" && state !== "Entregado" && estado !== "pagado") return false;
      // En vivo: oculta las ya entregadas, las pagadas y las canceladas (ya terminaron)
      if (mode === "live" && (state === "Entregado" || estado === "pagado" || estado === "cancelado")) return false;
      if (!q) return true;
      // Búsqueda: incluye número, mesa resuelta (p.ej. "Delivery 🛵") y cliente delivery
      const mesaDisplay = resolveMesaNombre(o).toLowerCase();
      const clienteDelivery = (o?.deliveryClienteNombre ?? o?.DeliveryClienteNombre ?? "").toLowerCase();
      const text = `${o?.numero || o?.id || ""} ${o?.mesa || o?.mesaNombre || ""} ${mesaDisplay} ${clienteDelivery}`.toLowerCase();
      return text.includes(q);
    });
    if (mode === "history") {
      list.sort((a, b) => new Date(b?.fechaCreacion ?? b?.FechaCreacion ?? 0).getTime() - new Date(a?.fechaCreacion ?? a?.FechaCreacion ?? 0).getTime());
    }
    return list;
  }, [orders, search, mode]);


  const liveCards = useMemo(() => {
    if (mode !== "live") return [];
    return getKdsCards(filtered);
  }, [filtered, mode]);

  if (loading) return <BackofficeListSkeletonLoading rows={6} />;

  return (
    <div className="min-w-0 flex flex-col h-[calc(100vh-80px)]">
      {error && <div className="shrink-0 mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      <section className="shrink-0 mb-4 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {mode === "live" ? (
              liveCards.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                  {liveCards.length} {liveCards.length === 1 ? "comanda abierta" : "comandas abiertas"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Cocina al día
                </span>
              )
            ) : (
              <span className="text-sm font-medium text-slate-500">
                Historial · {filtered.length} {filtered.length === 1 ? "orden" : "órdenes"}
              </span>
            )}
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar mesa o # orden..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none"
              />
            </div>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setMode("live")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${mode === "live" ? "bg-white text-slate-800 shadow" : "text-slate-500 hover:text-slate-800"}`}
              >
                <LayoutGrid className="h-4 w-4" /> En vivo
              </button>
              <button
                type="button"
                onClick={() => setMode("history")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${mode === "history" ? "bg-white text-slate-800 shadow" : "text-slate-500 hover:text-slate-800"}`}
              >
                <History className="h-4 w-4" /> Historial
              </button>
            </div>
            <button
              type="button"
              onClick={() => loadKitchen()}
              className="flex h-[36px] w-[36px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 transition active:scale-95"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
        {mode === "history" && (
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-400" />
              <label className="text-xs font-medium text-slate-500">Desde:</label>
              <input
                type="date"
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-500">Hasta:</label>
              <input
                type="date"
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none"
              />
            </div>
          </div>
        )}
      </section>

      {mode === "live" ? (
        <section className="flex-1 min-h-0 overflow-y-auto">
          {liveCards.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/70 px-6 text-center">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-50 via-white to-emerald-50 shadow-sm ring-1 ring-slate-200/70">
                <ChefHat className="h-10 w-10 text-indigo-500/80" strokeWidth={1.6} />
              </div>
              <h3 className="text-base font-bold text-slate-700">Cocina despejada</h3>
              <p className="mt-1 max-w-xs text-sm text-slate-400">
                Las nuevas comandas de mesas y delivery aparecerán aquí automáticamente.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-max pb-10">
              {liveCards.map((c) => (
                <KitchenTicketCard
                  key={c.id}
                  card={c}
                  isBusy={busyId === c.id}
                  onToggleItem={toggleItemCheck}
                  onPatchState={patchState}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm overflow-y-auto">
          {filtered.length === 0 && <p className="text-center text-sm text-slate-500 mt-10">No hay órdenes entregadas para mostrar.</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((o, i) => {
              const id = o?.id ?? o?.Id ?? i;
              const numero = o?.numero ?? o?.Numero ?? `#${id}`;
              const mesa = resolveMesaNombre(o);
              const items = Array.isArray(o?.Items ?? o?.items) ? (o?.Items ?? o?.items) : [];
              return (
                <article key={id} className="relative flex flex-col rounded-2xl overflow-hidden bg-white border border-slate-200/80 shadow-[0_2px_12px_rgb(0,0,0,0.04)] border-t-[4px] border-t-slate-400">
                  {/* Card Body */}
                  <div className="p-4 flex-1">
                    {/* Header: Mesa + State Badge */}
                    <div className="flex items-start justify-between mb-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[18px] font-extrabold text-slate-800 tracking-tight leading-none truncate">{mesa}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-200 shrink-0">
                        Entregado
                      </span>
                    </div>

                    {/* Sub-header: Orden + Fecha */}
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500 font-medium mb-3 pb-3 border-b border-black/5">
                      <span className="font-semibold text-slate-700 shrink-0">{numero}</span>
                      <span className="text-slate-300 shrink-0">•</span>
                      <span className="shrink-0">{formatDate(o?.fechaCreacion ?? o?.FechaCreacion)}</span>
                      {o?.mesero && (
                        <>
                          <span className="text-slate-300 shrink-0">•</span>
                          <span className="truncate">{o.mesero}</span>
                        </>
                      )}
                    </div>

                    {/* Products Container */}
                    <div className="rounded-xl border border-black/5 bg-slate-50/50 p-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Productos</p>
                      {items.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">Sin items.</p>
                      ) : (
                        <ul className="space-y-1">
                          {items.map((it, idx) => {
                            const itemId = it?.id ?? it?.Id ?? idx;
                            const qty = Number(it?.Cantidad ?? it?.cantidad ?? 0);
                            const producto = it?.Producto ?? it?.producto ?? "Producto";
                            const rawOpciones = it?.opcionesResumen ?? it?.OpcionesResumen ?? "";
                            const opcionesTexto = opcionesResumenSoloTextoOpcion(rawOpciones);
                            return (
                              <li key={itemId} className="flex items-start gap-2 text-xs font-medium text-slate-500 line-through opacity-85">
                                <span className="text-emerald-500 shrink-0 mt-0.5">✓</span>
                                <div className="min-w-0 flex-1">
                                  <span>
                                    {qty > 0 && <span className="font-bold mr-1">{qty}x</span>}
                                    {producto}
                                  </span>
                                  {opcionesTexto && (
                                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">({opcionesTexto})</p>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Bottom static banner */}
                  <div className="px-4 pb-4">
                    <div className="mt-1 rounded-xl bg-slate-100 border border-slate-200 px-3 py-2 text-center text-[12px] font-bold text-slate-600">
                      ✓ Orden finalizada
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
