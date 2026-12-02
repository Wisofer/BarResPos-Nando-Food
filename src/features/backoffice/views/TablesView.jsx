import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { backofficeApi } from "../services/backofficeApi.js";
import { usePosRealtime } from "../hooks/usePosRealtime.js";
import {
  BackofficeStatCardsListSkeleton,
} from "../components/Skeletons.jsx";
import { PosProductOpcionesModal } from "../components/PosProductOpcionesModal.jsx";
import { PosProcesarVentaModal } from "../components/PosProcesarVentaModal.jsx";
import { PosActionLoadingOverlay } from "../components/PosActionLoadingOverlay.jsx";
import { CancelPedidoPinModal } from "../components/CancelPedidoPinModal.jsx";
import SplitOrderModal from "../components/SplitOrderModal.jsx";
import { TableMoveOrderModal } from "../tables/TableMoveOrderModal.jsx";
import { TablesPlanoFullscreen } from "../tables/TablesPlanoFullscreen.jsx";
import { TablePosHeaderBar } from "../tables/TablePosHeaderBar.jsx";
import { TablePosMobileSection } from "../tables/TablePosMobileSection.jsx";
import { TablePosDesktopSection } from "../tables/TablePosDesktopSection.jsx";
import { printTablePrecuentaPreview } from "../tables/tableTicketHelpers.js";
import { TableFormDialog, LocationsManagerDialog, DetailDialog } from "./TablesViewDialogs.jsx";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import { ConfirmModal } from "../../../components/ui/ConfirmModal.jsx";
import { PAGINATION } from "../constants/pagination.js";
import { DEFAULT_TIPO_CAMBIO_USD } from "../utils/currency.js";
import { clearBusyUi, runWithBusyUi } from "../utils/runWithBusyUi.js";
import { buildUpdatePedidoPayloadForMesaChange } from "../utils/pedidoMesa.js";
import {
  extractPosOrdenResponseId,
  getOrdenItems,
  getOrdenPedidoId,
  getPedidoMontoNumeric,
  isCajaCerradaMessageNormalized,
  isPosOrdenVacioResponse,
  isStockShortageConflict409,
  mapBackendItemsToCart,
  normalizeApiErrorMessage,
  parsePosBackendLineId,
  posCartToModalLines,
  posCartToPedidoItemsPayload,
  posCartToPosOrdenProductos,
  unwrapEnvelope,
} from "../utils/posPedido.js";
import { isAdminUser, isCajeroUser } from "../utils/auth.js";
import {
  pagoResponseHasReciboPrintChannel,
  printKitchenTicketAfterEnviarCocina,
  tryPrintReciboFromPagoResponse,
} from "../utils/backofficePrint.js";
import { buildPagoPayload } from "../utils/paymentPayload.js";
import { fetchPosProductosYCategorias } from "../utils/posCatalogLoad.js";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import {
  mesaEsOcupadaVisual,
  mesaEsReservada,
  normalizeMesaEstado,
} from "../tables/mesaVisual.js";
import {
  MESA_PLANO_CONFIG_KEY,
  parseMesaPlanoConfig,
  writeMesaPlanoPositions,
} from "../utils/mesaPlanoLayout.js";
import { TablesMesasFloorPlan } from "../tables/TablesMesasFloorPlan.jsx";
import { TablesMesasStatsBar } from "../tables/TablesMesasStatsBar.jsx";
import { TablesMesasZonesGrid } from "../tables/TablesMesasZonesGrid.jsx";
import {
  buildOpcionesResumenLocal,
  genPosLineId,
  getSingleGrupoOpcionesForPosInline,
  normalizeOpcionesGrupos,
  normalizeOpcionesSeleccionadas,
  opcionesSeleccionadasKey,
  posLineMergeKey,
  productoTieneOpcionesVisibles,
  calcularPreciosOpciones,
  withOpcionesNormalizadas,
} from "../utils/productoOpciones.js";

export function TablesView({ onPosOpenChange, currencySymbol = "C$", openView }) {
  const snackbar = useSnackbar();
  const { user } = useAuth();
  const [tables, setTables] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedTable] = useState(null);
  const [activeOrder] = useState(null);
  const [posOpen, setPosOpen] = useState(false);

  const setPosOpenAndNotify = useCallback(
    (next) => {
      setPosOpen(next);
      if (typeof onPosOpenChange === "function") onPosOpenChange(next);
    },
    [onPosOpenChange]
  );
  const [posLoading, setPosLoading] = useState(false);
  const [posTable, setPosTable] = useState(null);
  const [posCategories, setPosCategories] = useState([]);
  const [posProducts, setPosProducts] = useState([]);
  const [posCategory, setPosCategory] = useState("");
  const [posSearch, setPosSearch] = useState("");
  const [posCart, setPosCart] = useState([]);
  const [posOrderId, setPosOrderIdState] = useState(null);
  const [posCommitted, setPosCommitted] = useState(false);
  const [posSyncUnverified, setPosSyncUnverified] = useState(false);
  const [posActionBusy, setPosActionBusy] = useState(false);
  const [posBusyMessage, setPosBusyMessage] = useState("");
  const [posMobileTab, setPosMobileTab] = useState("products");
  const [activeTableMenu, setActiveTableMenu] = useState(null);
  const posOrderIdRef = useRef(posOrderId);
  /** Cola: cada POST /pos/ordenes se procesa en orden (evita perder clics y desajuste stock/UI). */
  const posSyncChainRef = useRef(Promise.resolve());
  const posSyncPendingCountRef = useRef(0);
  const posCartRef = useRef([]);
  const posTableRef = useRef(posTable);
  const posSyncTargetRef = useRef(null);
  const posSyncBufferRef = useRef(null);
  const posSyncTimeoutIdRef = useRef(null);
  const posOpeningRef = useRef(false);
  const [form, setForm] = useState({
    id: null,
    numero: "",
    capacidad: 4,
    estado: "Libre",
    ubicacionId: "",
  });
  const tableIllustration = "assets/images/minimalist-restaurant-table-icon--front-view--two-.png";
  const [confirmDeleteTable, setConfirmDeleteTable] = useState({ open: false, id: null });
  const [saleModalOpen, setSaleModalOpen] = useState(false);

  const [saleModalLines, setSaleModalLines] = useState([]);
  const [saleBackendTotal, setSaleBackendTotal] = useState(null);
  const [saleOrdenId, setSaleOrdenId] = useState(null);
  const [saleProcessing, setSaleProcessing] = useState(false);
  const saleProcessingGuardRef = useRef(false);
  const pendingPaymentRef = useRef(null);
  const [tipoCambio, setTipoCambio] = useState(null);
  const [locationsModalOpen, setLocationsModalOpen] = useState(false);
  const [locationForm, setLocationForm] = useState({ id: null, nombre: "", descripcion: "", activo: true });
  const [confirmDeleteLocation, setConfirmDeleteLocation] = useState({ open: false, id: null, name: "" });
  const [showInactiveLocations, setShowInactiveLocations] = useState(false);
  const [cajaAbierta, setCajaAbierta] = useState(null);
  const mesaRefreshInFlight = useRef(null);
  const mesaRefreshQueued = useRef(false);
  const tablesRequestSequence = useRef(0);
  const [posOpcionesModal, setPosOpcionesModal] = useState({ open: false, product: null });
  const [posActiveOrders, setPosActiveOrders] = useState([]);
  const posActiveOrdersRef = useRef(posActiveOrders);
  useEffect(() => { posActiveOrdersRef.current = posActiveOrders; }, [posActiveOrders]);
  const [splitOrderOpen, setSplitOrderOpen] = useState(false);
  const [posInlineOpcionesProduct, setPosInlineOpcionesProduct] = useState(null);
  const [moveOrderOpen, setMoveOrderOpen] = useState(false);
  const [moveOrderTargetId, setMoveOrderTargetId] = useState("");
  const [moveOrderCandidates, setMoveOrderCandidates] = useState([]);
  const [moveOrderSearch, setMoveOrderSearch] = useState("");
  const [moveOrderSelectedZone, setMoveOrderSelectedZone] = useState("");
  const [posCancelPinOpen, setPosCancelPinOpen] = useState(false);
  const [posCancelItemPinOpen, setPosCancelItemPinOpen] = useState(false);
  const [pendingCancelItemLineId, setPendingCancelItemLineId] = useState(null);
  /** "zonas" | "plano" */
  const [mesasLayoutMode, setMesasLayoutMode] = useState("zonas");
  const [enableVistaZonas, setEnableVistaZonas] = useState(true);
  const [enableVistaPlano, setEnableVistaPlano] = useState(true);
  const [planoFullScreen, setPlanoFullScreen] = useState(false);
  const [isEditingPlano, setIsEditingPlano] = useState(false);
  const reorganizarPlanoRef = useRef(() => {});
  const latestPlanoPositionsRef = useRef(null);
  const isAdmin = isAdminUser(user);
  const isCajeroOrAdmin = isAdmin || isCajeroUser(user);

  const toggleEditingPlano = useCallback(async () => {
    setIsEditingPlano((prev) => {
      const willLock = prev; // si estaba en true (editando), ahora se bloqueará (guardar)
      if (willLock && latestPlanoPositionsRef.current) {
        const positionsToSave = latestPlanoPositionsRef.current;
        const jsonStr = JSON.stringify(positionsToSave);
        backofficeApi
          .upsertConfiguracion(
            MESA_PLANO_CONFIG_KEY,
            jsonStr,
            "Distribución y coordenadas del plano 2D de mesas del restaurante"
          )
          .then(() => {
            snackbar.success("Distribución del plano de mesas guardada en el servidor.");
          })
          .catch((err) => {
            console.error("Error al guardar plano de mesas:", err);
            snackbar.info("Plano guardado localmente (servidor no disponible).");
          });
      }
      return !prev;
    });
  }, [snackbar]);

  const syncCajaEstado = useCallback(async () => {
    try {
      const caja = await backofficeApi.cajaEstado();
      const abierta = Boolean(caja?.abierta ?? caja?.Abierta ?? (caja?.estado || "").toLowerCase() === "abierto");
      setCajaAbierta(abierta);
      return abierta;
    } catch {
      setCajaAbierta(false);
      return false;
    }
  }, []);

  const normalizeLocation = (l) => ({
    id: l?.id ?? l?.Id,
    nombre: l?.nombre ?? l?.Nombre ?? "",
    descripcion: l?.descripcion ?? l?.Descripcion ?? "",
    activo: l?.activo ?? l?.Activo ?? true,
  });

  const mapTable = (m, i) => ({
    id: m.id ?? m.Id,
    displayId: m.numero || m.codigo || `M-${String(i + 1).padStart(2, "0")}`,
    capacity: m.capacidad || 4,
    zone: m.ubicacion?.nombre || m.ubicacion || "Salon",
    status: m.estado || "Libre",
    activeOrdersCount: Number(m.ordenesActivas || 0),
    hasActiveOrder: Number(m.ordenesActivas || 0) > 0 || String(m.estado || "").toLowerCase() === "ocupada",
    detail: m.ordenesActivas > 0 ? `${m.ordenesActivas} orden(es) activa(s)` : "Lista para atender",
  });

  const loadTables = useCallback(async () => {
    const sequence = ++tablesRequestSequence.current;
    const data = await backofficeApi.listMesas({ page: 1, pageSize: PAGINATION.LIST_LARGE });
    const items = data?.items || [];
    const mapped = (Array.isArray(items) ? items.map(mapTable) : []).sort((a, b) => {
      const z = String(a.zone || "").localeCompare(String(b.zone || ""), "es", { numeric: true });
      if (z !== 0) return z;
      return String(a.displayId || "").localeCompare(String(b.displayId || ""), "es", { numeric: true });
    });
    if (sequence === tablesRequestSequence.current) setTables(mapped);
  }, []);

  useEffect(() => {
    let mounted = true;

    Promise.all([
      loadTables(),
      backofficeApi.catalogoUbicaciones(),
      backofficeApi.cajaEstado().catch(() => null),
      backofficeApi.configuracionTipoCambio().catch(() => null),
      backofficeApi.configuraciones().catch(() => []),
    ])
      .then(([, ubic, caja, tc, config]) => {
        if (!mounted) return;
        const raw = Array.isArray(ubic) ? ubic : ubic?.items || [];
        setLocations(raw.map(normalizeLocation));
        const abierta = Boolean(caja?.abierta ?? caja?.Abierta ?? (caja?.estado || "").toLowerCase() === "abierto");
        setCajaAbierta(caja ? abierta : null);
        const tcValue = Number(tc?.tipoCambioDolar ?? tc?.TipoCambioDolar ?? tc?.valor ?? 0);
        if (Number.isFinite(tcValue) && tcValue > 0) setTipoCambio(tcValue);
        else setTipoCambio(DEFAULT_TIPO_CAMBIO_USD);

        const list = Array.isArray(config) ? config : config?.items || [];
        const hasZonas = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "") === "Mesas:HabilitarVistaZonas");
        const hasPlano = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "") === "Mesas:HabilitarVistaPlano");
        const planoDistribucion = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "") === MESA_PLANO_CONFIG_KEY);
        if (planoDistribucion) {
          const val = planoDistribucion.valor ?? planoDistribucion.Valor;
          const parsed = parseMesaPlanoConfig(val);
          if (parsed && Object.keys(parsed).length > 0) {
            writeMesaPlanoPositions(parsed);
          }
        }
        const ez = hasZonas ? hasZonas.valor !== "false" && hasZonas.Valor !== "false" : true;
        const ep = hasPlano ? hasPlano.valor !== "false" && hasPlano.Valor !== "false" : true;
        setEnableVistaZonas(ez);
        setEnableVistaPlano(ep);

        if (ez && !ep) {
          setMesasLayoutMode("zonas");
        } else if (!ez && ep) {
          setMesasLayoutMode("plano");
        }
      })
      .catch((e) => {
        if (!mounted) return;
        setError(e.message || "No se pudo cargar mesas.");
      })
      .finally(() => mounted && setLoading(false));

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshTablesInBackground = useCallback((queueIfBusy = false) => {
    if (navigator.onLine === false) return;
    if (mesaRefreshInFlight.current) {
      if (queueIfBusy) mesaRefreshQueued.current = true;
      return;
    }

    mesaRefreshInFlight.current = (async () => {
      let refreshCaja = queueIfBusy || cajaAbierta === null;
      do {
        mesaRefreshQueued.current = false;
        const requests = [loadTables()];
        if (refreshCaja) {
          requests.push(backofficeApi.cajaEstado()
            .then((caja) => {
              const abierta = Boolean(caja?.abierta ?? caja?.Abierta ?? (caja?.estado || "").toLowerCase() === "abierto");
              setCajaAbierta(caja ? abierta : null);
            })
            .catch(() => setCajaAbierta(null)));
        }
        await Promise.allSettled(requests);
        refreshCaja = mesaRefreshQueued.current;
      } while (mesaRefreshQueued.current && navigator.onLine !== false);
    })().finally(() => {
      mesaRefreshInFlight.current = null;
    });
  }, [cajaAbierta, loadTables]);

  const { connected: realtimeConnected } = usePosRealtime(["mesas", "caja"], () => {
    refreshTablesInBackground(true);
  });

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refreshTablesInBackground();
    };
    const markCajaUnverified = () => setCajaAbierta(null);
    const pollTimer = setInterval(refreshIfVisible, realtimeConnected ? 30000 : 4000);
    window.addEventListener("focus", refreshIfVisible);
    window.addEventListener("offline", markCajaUnverified);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      clearInterval(pollTimer);
      window.removeEventListener("focus", refreshIfVisible);
      window.removeEventListener("offline", markCajaUnverified);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [realtimeConnected, refreshTablesInBackground]);

  const openCreate = () => {
    setForm({ id: null, numero: "", capacidad: 4, estado: "Libre", ubicacionId: locations[0]?.id || "" });
    setFormOpen(true);
  };

  const reloadLocations = async () => {
    const ubic = await backofficeApi.catalogoUbicaciones();
    const raw = Array.isArray(ubic) ? ubic : ubic?.items || [];
    setLocations(raw.map(normalizeLocation));
  };

  const openLocationsManager = () => {
    if (typeof openView === "function") {
      openView("locations");
    } else {
      setLocationsModalOpen(true);
      setLocationForm({ id: null, nombre: "", descripcion: "", activo: true });
    }
  };

  const editLocation = async (id) => {
    setSaving(true);
    setError("");
    try {
      const data = await backofficeApi.getUbicacion(id);
      setLocationForm({
        id: data?.id ?? id,
        nombre: data?.nombre || "",
        descripcion: data?.descripcion || "",
        activo: data?.activo !== false,
      });
    } catch (e) {
      const msg = e?.message || "No se pudo cargar ubicación.";
      snackbar.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = {
        nombre: locationForm.nombre.trim(),
        descripcion: locationForm.descripcion?.trim() || null,
        activo: Boolean(locationForm.activo),
      };
      if (locationForm.id) await backofficeApi.updateUbicacion(locationForm.id, body);
      else await backofficeApi.createUbicacion(body);
      await reloadLocations();
      await loadTables();
      setLocationForm({ id: null, nombre: "", descripcion: "", activo: true });
      snackbar.success(locationForm.id ? "Ubicación actualizada." : "Ubicación creada.");
    } catch (e) {
      const msg = e?.message || "No se pudo guardar ubicación.";
      snackbar.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const removeLocation = async (id) => {
    setSaving(true);
    setError("");
    try {
      await backofficeApi.deleteUbicacion(id);
      await reloadLocations();
      await loadTables();
      setConfirmDeleteLocation({ open: false, id: null, name: "" });
      if (locationForm.id === id) setLocationForm({ id: null, nombre: "", descripcion: "", activo: true });
      snackbar.success("Ubicación eliminada/desactivada.");
    } catch (e) {
      const msg = e?.message || "No se pudo eliminar ubicación.";
      snackbar.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const toggleLocationActive = async (loc, nextActive) => {
    setSaving(true);
    setError("");
    try {
      await backofficeApi.updateUbicacion(loc.id, {
        nombre: loc.nombre || "",
        descripcion: loc.descripcion || null,
        activo: Boolean(nextActive),
      });
      await reloadLocations();
      await loadTables();
      snackbar.success(nextActive ? "Ubicación reactivada." : "Ubicación desactivada.");
    } catch (e) {
      const msg = e?.message || "No se pudo actualizar estado de ubicación.";
      snackbar.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const openEdit = async (id) => {
    setSaving(true);
    setError("");
    try {
      const m = await backofficeApi.getMesa(id);
      setForm({
        id: m.id,
        numero: m.numero || "",
        capacidad: m.capacidad || 4,
        estado: m.estado || "Libre",
        ubicacionId: m.ubicacionId || "",
      });
      setFormOpen(true);
    } catch (e) {
      setError(e.message || "No se pudo cargar detalle de mesa.");
    } finally {
      setSaving(false);
    }
  };

  const saveTable = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (!form.ubicacionId) {
        setError("Seleccioná una ubicación para la mesa.");
        setSaving(false);
        return;
      }
      const body = {
        numero: form.numero,
        capacidad: Number(form.capacidad),
        estado: form.estado,
        ubicacionId: Number(form.ubicacionId),
      };
      if (form.id) await backofficeApi.updateMesa(form.id, body);
      else await backofficeApi.createMesa(body);
      await loadTables();
      setFormOpen(false);
      snackbar.success(form.id ? "Mesa actualizada." : "Mesa creada.");
    } catch (e2) {
      snackbar.error(e2.message || "No se pudo guardar la mesa.");
    } finally {
      setSaving(false);
    }
  };

  const refreshPosTableFromBackend = async (mesaId, target = null) => {
    try {
      const m = await backofficeApi.getMesa(mesaId);
      if (m && posTableRef.current?.id === mesaId && (!target || posSyncTargetRef.current === target)) {
        setPosTable(mapTable(m, 0));
      }
    } catch {
      /* ignore */
    }
  };

  const handleReservarMesa = async () => {
    if (!posTable || posOrderId) return;
    if (normalizeMesaEstado(posTable.status) !== "Libre") return;
    try {
      await runWithBusyUi(
        { setBusy: setPosActionBusy, setMessage: setPosBusyMessage, caption: "Reservando mesa…" },
        async () => {
          setError("");
          await backofficeApi.patchMesaEstado(posTable.id, "Reservada");
          await loadTables();
          await refreshPosTableFromBackend(posTable.id);
          snackbar.success("Mesa reservada.");
        },
      );
    } catch (e) {
      const msg = e?.message || "No se pudo reservar la mesa.";
      snackbar.error(msg);
    }
  };

  const handleLiberarReserva = async () => {
    if (!posTable || posOrderId) return;
    if (!mesaEsReservada(posTable)) return;
    try {
      await runWithBusyUi(
        { setBusy: setPosActionBusy, setMessage: setPosBusyMessage, caption: "Quitando reserva…" },
        async () => {
          setError("");
          await backofficeApi.patchMesaEstado(posTable.id, "Libre");
          await loadTables();
          await refreshPosTableFromBackend(posTable.id);
          snackbar.success("Reserva quitada; mesa libre.");
        },
      );
    } catch (e) {
      const msg = e?.message || "No se pudo quitar la reserva.";
      snackbar.error(msg);
    }
  };

  const removeTable = async (id) => {
    setSaving(true);
    setError("");
    try {
      await backofficeApi.deleteMesa(id);
      await loadTables();
      snackbar.success("Mesa eliminada/desactivada.");
    } catch (e) {
      snackbar.error(e.message || "No se pudo eliminar la mesa.");
    } finally {
      setSaving(false);
    }
  };

  const openPosView = async (table) => {
    if (posOpeningRef.current || posTableRef.current) return;
    posOpeningRef.current = true;
    const abiertaAhora = await syncCajaEstado();
    if (!abiertaAhora) {
      posOpeningRef.current = false;
      snackbar.info("Caja cerrada: no se puede abrir POS en mesas.");
      return;
    }
    // Cancelar y limpiar cualquier buffer/temporizador de la mesa anterior antes de abrir la nueva.
    if (posSyncTimeoutIdRef.current) {
      clearTimeout(posSyncTimeoutIdRef.current);
      posSyncTimeoutIdRef.current = null;
    }
    posSyncBufferRef.current = null;
    posSyncTargetRef.current = null;
    posSyncChainRef.current = Promise.resolve();
    posSyncPendingCountRef.current = 0;
    setPosOpenAndNotify(true);
    posTableRef.current = table;
    setPosTable(table);
    setActiveTableMenu(null);
    setPosOrderId(null);
    setPosCommitted(false);
    setPosSyncUnverified(false);
    setPosLoading(true);
    setPosSearch("");
    setPosCategory("");
    setPosCart([]);
    setPosMobileTab("products");
    setPosInlineOpcionesProduct(null);
    setPosOpcionesModal({ open: false, product: null });
    try {
      const [ordenesResp, catalog] = await Promise.all([
        backofficeApi.getMesaOrdenesActivas(table.id),
        fetchPosProductosYCategorias(backofficeApi, PAGINATION.POS_PRODUCTOS),
      ]);
      if (posTableRef.current?.id !== table.id) return;
      const ordenes = unwrapEnvelope(ordenesResp) || [];

      if (ordenes.length > 0) {
        const primera = ordenes[0];
        setPosOrderId(getOrdenPedidoId(primera, null));
        const backendItems = getOrdenItems(primera);
        if (backendItems) {
          setPosCart(mapBackendItemsToCart(backendItems));
          setPosCommitted(true);
        } else {
          setPosCart([]);
          setPosCommitted(false);
        }
        setPosActiveOrders(ordenes.length > 1 ? ordenes : []);
      } else {
        setPosCart([]);
        setPosCommitted(false);
      }

      setPosProducts(catalog.products);
      setPosCategories(catalog.categories);
    } catch (e) {
      if (posTableRef.current?.id !== table.id) return;
      posTableRef.current = null;
      setPosTable(null);
      setPosOpenAndNotify(false);
      snackbar.error(e.message || "No se pudo verificar el pedido y el catálogo de la mesa.");
    } finally {
      posOpeningRef.current = false;
      setPosLoading(false);
    }
  };

  const zones = useMemo(() => {
    const grouped = new Map();
    tables.forEach((t) => {
      const zone = String(t.zone || "SALON").trim() || "SALON";
      if (!grouped.has(zone)) grouped.set(zone, []);
      grouped.get(zone).push(t);
    });
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b, "es", { numeric: true }))
      .map(([name, items]) => ({
        name,
        items: [...items].sort((a, b) =>
          String(a.displayId || "").localeCompare(String(b.displayId || ""), "es", { numeric: true })
        ),
      }));
  }, [tables]);

  const mesasPlanoList = useMemo(() => {
    return [...tables].sort((a, b) => {
      const z = String(a.zone || "").localeCompare(String(b.zone || ""), "es");
      if (z !== 0) return z;
      return String(a.displayId || "").localeCompare(String(b.displayId || ""), "es", { numeric: true });
    });
  }, [tables]);

  const mesasVistaExpandida = mesasLayoutMode === "plano";

  const mesaStats = useMemo(() => {
    let libres = 0;
    let ocupadas = 0;
    let reservadas = 0;
    for (const t of tables) {
      if (mesaEsOcupadaVisual(t)) ocupadas += 1;
      else if (mesaEsReservada(t)) reservadas += 1;
      else libres += 1;
    }
    return { libres, ocupadas, reservadas };
  }, [tables]);

  const filteredPosProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return posProducts.filter((p) => {
      const categoryMatch = !posCategory || String(p.categoriaProductoId || "") === String(posCategory);
      if (!categoryMatch) return false;
      if (!q) return true;
      return `${p.nombre || ""} ${p.codigo || ""}`.toLowerCase().includes(q);
    });
  }, [posProducts, posCategory, posSearch]);

  const posInlineOpcionesPick = useMemo(
    () => (posInlineOpcionesProduct ? getSingleGrupoOpcionesForPosInline(posInlineOpcionesProduct) : null),
    [posInlineOpcionesProduct]
  );

  if (posInlineOpcionesProduct && !posInlineOpcionesPick) {
    setPosInlineOpcionesProduct(null);
  }

  const posProductGridClass =
    "grid auto-rows-min grid-cols-2 gap-2 overflow-auto content-start items-stretch sm:grid-cols-3";
  /** Sub-opciones de un producto (sin imagen). Mismo gradiente que `PosProductCatalogTile` sin imagen. */
  const posOpcionTileShell =
    "flex min-h-[96px] w-full flex-col justify-end gap-0.5 rounded-lg border border-slate-200/90 bg-gradient-to-b from-slate-200 to-slate-500 px-2.5 py-2.5 text-left text-[10px] font-bold leading-tight text-white shadow sm:min-h-[104px] [text-shadow:0_0_6px_rgba(255,255,255,0.35),0_1px_2px_rgba(0,0,0,0.08),0_0_1px_rgba(255,255,255,0.4)] disabled:cursor-not-allowed disabled:opacity-60";

  const rollbackPosLineByLineId = (lineId, cantidad) => {
    if (lineId == null || lineId === "") return;
    const current = [...posCartRef.current];
    const idx = current.findIndex((x) => x.lineId === lineId);
    if (idx < 0) return;
    const currentQty = Number(current[idx].qty || 0);
    const newQty = Math.max(0, currentQty - Number(cantidad || 1));
    if (newQty <= 0) current.splice(idx, 1);
    else current[idx] = { ...current[idx], qty: newQty };
    posCartRef.current = current;
    setPosCart(current);
  };

  const setPosOrderId = (orderId) => {
    if (posSyncTargetRef.current?.orderId !== orderId) posSyncTargetRef.current = null;
    posOrderIdRef.current = orderId;
    setPosOrderIdState(orderId);
  };

  const getPosSyncTarget = () => {
    const tableId = posTableRef.current?.id;
    if (tableId == null) return null;
    let target = posSyncTargetRef.current;
    if (!target || target.tableId !== tableId) {
      target = { tableId, orderId: posOrderIdRef.current };
      posSyncTargetRef.current = target;
    }
    return target;
  };

  const flushPosSyncBuffer = () => {
    if (posSyncTimeoutIdRef.current) {
      clearTimeout(posSyncTimeoutIdRef.current);
      posSyncTimeoutIdRef.current = null;
    }
    const batch = posSyncBufferRef.current;
    if (!batch) return Promise.resolve();
    posSyncBufferRef.current = null;
    const { target, items } = batch;

    posSyncPendingCountRef.current += 1;
    posSyncChainRef.current = posSyncChainRef.current
      .then(async () => {
        if (target.unverified) return;
        const currentId = target.orderId;
        const productos = items.map((item) => {
          const productoId = Number(item.product?.id ?? item.product?.Id);
          return withOpcionesNormalizadas(
            { productoId, cantidad: item.cantidad, notas: item.notas },
            item.opsNorm
          );
        });

        let data;
        try {
          data = await backofficeApi.posOrdenes({
            mesaId: Number(target.tableId),
            ordenId: currentId ?? undefined,
            observaciones: "",
            productos,
          });
        } catch (e) {
          if (posSyncTargetRef.current !== target) return;
          if (e?.code === "NETWORK_ERROR" || e?.code === "TIMEOUT" || e?.status >= 500) {
            target.unverified = true;
            setPosSyncUnverified(true);
            return;
          }
          for (const item of items) {
            for (const rb of item.rollbackLines) {
              rollbackPosLineByLineId(rb.lineId, rb.cantidad);
            }
          }
          const msg = e?.message || "No se pudo agregar los productos en backend.";
          const status = e?.status;
          const normalized = normalizeApiErrorMessage(msg);
          const cajaCerrada = isCajaCerradaMessageNormalized(normalized);
          if (cajaCerrada) {
            setCajaAbierta(false);
            await syncCajaEstado();
          }
          const stockConflict = isStockShortageConflict409(status, normalized, cajaCerrada);
          snackbar.error(stockConflict && !/^stock\b/i.test(msg) ? `Stock: ${msg}` : msg);
          return;
        }

        const responseId = extractPosOrdenResponseId(data);
        if (!responseId) {
          target.unverified = true;
          if (posSyncTargetRef.current === target) {
            setPosSyncUnverified(true);
          }
          return;
        }
        target.orderId = responseId;
        if (posSyncTargetRef.current === target) {
          if (target.orderId && target.orderId !== currentId) setPosOrderId(target.orderId);
          setPosCommitted(true);
          void refreshPosTableFromBackend(target.tableId, target);
          if (posActiveOrdersRef.current.length > 1) {
            void refreshPosActiveOrders(target).catch(() => {});
          }
        }
        void loadTables().catch(() => {});
      })
      .catch(() => {})
      .finally(() => {
        posSyncPendingCountRef.current = Math.max(0, posSyncPendingCountRef.current - 1);
      });

    return posSyncChainRef.current;
  };

  const syncPosDeltaAdd = (product, cantidad = 1, opcionesSeleccionadas = [], notas = "", rollbackLineId = null) => {
    const target = getPosSyncTarget();
    if (!target) return;

    const opsNorm = normalizeOpcionesSeleccionadas(opcionesSeleccionadas);
    const notasTrim = String(notas ?? "").trim();
    const pid = Number(product?.id ?? product?.Id);

    if (posSyncBufferRef.current && posSyncBufferRef.current.target !== target) {
      void flushPosSyncBuffer();
    }
    if (posSyncTimeoutIdRef.current) {
      clearTimeout(posSyncTimeoutIdRef.current);
    }

    const batch = posSyncBufferRef.current ?? { target, items: [] };
    posSyncBufferRef.current = batch;
    const key = opcionesSeleccionadasKey(opsNorm);
    const existing = batch.items.find(
      (item) =>
        Number(item.product?.id ?? item.product?.Id) === pid &&
        opcionesSeleccionadasKey(item.opsNorm) === key &&
        item.notas === notasTrim
    );

    if (existing) {
      existing.cantidad += cantidad;
      if (rollbackLineId) existing.rollbackLines.push({ lineId: rollbackLineId, cantidad });
    } else {
      batch.items.push({
        product,
        cantidad,
        opsNorm,
        notas: notasTrim,
        rollbackLines: rollbackLineId ? [{ lineId: rollbackLineId, cantidad }] : [],
      });
    }

    posSyncTimeoutIdRef.current = setTimeout(() => {
      posSyncTimeoutIdRef.current = null;
      void flushPosSyncBuffer();
    }, 400);
  };

  const addProductToCart = async (product) => {
    if (posActionBusy || saleProcessing || saleModalOpen) return;
    if (!cajaAbierta) {
      const abiertaAhora = await syncCajaEstado();
      if (!abiertaAhora) {
        snackbar.info("Caja cerrada: no se puede agregar productos.");
        return;
      }
    }
    if (productoTieneOpcionesVisibles(product)) {
      if (getSingleGrupoOpcionesForPosInline(product)) {
        setPosInlineOpcionesProduct(product);
        return;
      }
      setPosOpcionesModal({ open: true, product });
      return;
    }
    const pid = Number(product?.id ?? product?.Id);
    const emptyKey = "";
    const mergeTarget = posLineMergeKey([], "");

    const prev = posCartRef.current;
    const idx = prev.findIndex(
      (x) => Number(x.id) === pid && posLineMergeKey(x.opcionesSeleccionadas, x.notas) === mergeTarget && (!x.estado || x.estado === "Pendiente" || x.estado === "Pending")
    );
    let ops, notas, rollbackLineId, next;
    if (idx >= 0) {
      const line = prev[idx];
      ops = normalizeOpcionesSeleccionadas(line.opcionesSeleccionadas);
      notas = String(line.notas ?? "").trim();
      rollbackLineId = line.lineId;
      next = [...prev];
      next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
    } else {
      const nextLineId = genPosLineId();
      ops = [];
      notas = "";
      rollbackLineId = nextLineId;
      next = [
        ...prev,
        {
          lineId: nextLineId,
          id: pid,
          name: product.nombre || product.Nombre || "Producto",
          price: Number(product.precio ?? product.Precio ?? 0),
          qty: 1,
          opcionesSeleccionadas: [],
          opcionesKey: emptyKey,
          opcionesResumen: "",
          notas: "",
        },
      ];
    }
    posCartRef.current = next;
    setPosCart(next);
    setPosCommitted(false);
    void syncPosDeltaAdd(product, 1, ops, notas, rollbackLineId);
  };

  const pickPosInlineOpcion = (prod, grupoId, opcion) => {
    const oid = Number(opcion?.id ?? opcion?.Id);
    if (!Number.isFinite(oid) || !Number.isFinite(Number(grupoId))) return;
    if (posActionBusy || !cajaAbierta) return;
    setPosInlineOpcionesProduct(null);
    confirmAddProductWithOpciones(prod, [{ grupoId: Number(grupoId), opcionId: oid }]);
  };

  const confirmAddProductWithOpciones = (product, opcionesSeleccionadas) => {
    if (posActionBusy || saleProcessing || saleModalOpen) return;
    const pid = Number(product?.id ?? product?.Id);
    const grupos = normalizeOpcionesGrupos(product);
    const opsNorm = normalizeOpcionesSeleccionadas(opcionesSeleccionadas);
    const key = opcionesSeleccionadasKey(opsNorm);
    const base = Number(product.precio ?? product.Precio ?? 0);
    const { sumaExtras, precioReemplazo, tieneReemplazo } = calcularPreciosOpciones(grupos, opsNorm);
    const finalPrice = (tieneReemplazo ? precioReemplazo : base) + sumaExtras;
    const resumen = buildOpcionesResumenLocal(grupos, opsNorm);
    const mergeTarget = posLineMergeKey(opsNorm, "");

    const prev = posCartRef.current;
    const idx = prev.findIndex(
      (x) => Number(x.id) === pid && posLineMergeKey(x.opcionesSeleccionadas, x.notas) === mergeTarget && (!x.estado || x.estado === "Pendiente" || x.estado === "Pending")
    );
    let ops, notas, rollbackLineId, next;
    if (idx >= 0) {
      const line = prev[idx];
      ops = normalizeOpcionesSeleccionadas(line.opcionesSeleccionadas);
      notas = String(line.notas ?? "").trim();
      rollbackLineId = line.lineId;
      next = [...prev];
      next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
    } else {
      const nextLineId = genPosLineId();
      ops = opsNorm;
      notas = "";
      rollbackLineId = nextLineId;
      next = [
        ...prev,
        {
          lineId: nextLineId,
          id: pid,
          name: product.nombre || product.Nombre || "Producto",
          price: finalPrice,
          qty: 1,
          opcionesSeleccionadas: opsNorm,
          opcionesKey: key,
          opcionesResumen: resumen,
          notas: "",
        },
      ];
    }
    posCartRef.current = next;
    setPosCart(next);
    setPosCommitted(false);
    void syncPosDeltaAdd(product, 1, ops, notas, rollbackLineId);
  };

  const applyPosOrdenVacio = async () => {
    setPosOrderId(null);
    setPosCart([]);
    posCartRef.current = [];
    await loadTables();
    if (posTable) await refreshPosTableFromBackend(posTable.id);
  };

  const refreshPosActiveOrders = async (target = null) => {
    if (!posTable) return [];
    const env = await backofficeApi.getMesaOrdenesActivas(posTable.id).catch(() => null);
    const ordenes = unwrapEnvelope(env) || [];
    if (!target || target === posSyncTargetRef.current) setPosActiveOrders(ordenes);
    return ordenes;
  };

  const switchPosOrder = async (orderId, skipRefresh, ordenesOverride) => {
    if (!orderId) return;
    await flushPosSyncBuffer();
    if (!skipRefresh && posSyncPendingCountRef.current > 0) {
      try { await posSyncChainRef.current; } catch { /* ignore */ }
    }
    if (posSyncTargetRef.current?.unverified) return;
    let ordenes = ordenesOverride ?? posActiveOrders;
    if (!skipRefresh && !ordenesOverride && ordenes.length > 1) {
      ordenes = await refreshPosActiveOrders();
    }
    const order = ordenes.find((o) => Number(o.id) === Number(orderId));
    if (!order) return;
    setPosOrderId(order.id);
    const backendItems = getOrdenItems(order);
    const mapped = backendItems ? mapBackendItemsToCart(backendItems) : [];
    setPosCart(mapped);
    posCartRef.current = mapped;
    setPosCommitted(true);
  };

  const handleSepararCuenta = async (lineasAMover) => {
    if (lineasAMover.length === 0) return;
    setPosActionBusy(true);
    try {
      let orderId = posOrderId ?? posOrderIdRef.current;
      if (!orderId && posCart.length > 0) {
        await ensurePosOrderSynced();
        orderId = posOrderIdRef.current;
      }
      if (!orderId) {
        snackbar.error("No hay una orden activa para separar.");
        return;
      }
      await backofficeApi.pedidoSeparar(orderId, { lineasAMover });
      snackbar.success("Cuenta separada exitosamente.");
      setSplitOrderOpen(false);
      const env = await backofficeApi.getMesaOrdenesActivas(posTable.id);
      const ordenes = unwrapEnvelope(env) || [];
      setPosActiveOrders(ordenes);
      if (ordenes.length > 0) switchPosOrder(ordenes[0].id, true, ordenes);
    } catch (e) {
      snackbar.error(e?.message || "Error al separar la cuenta.");
    } finally {
      setPosActionBusy(false);
    }
  };

  const reloadPosCartFromMesaActiva = async () => {
    if (!posTable) return;
    const currentId = posOrderIdRef.current;
    if (currentId) {
      await reloadPosCartFromPedido(currentId);
      return;
    }
    const freshRaw = await backofficeApi.getMesaOrdenActiva(posTable.id);
    const fresh = unwrapEnvelope(freshRaw);
    const backendItems = getOrdenItems(fresh);
    const mapped = backendItems ? mapBackendItemsToCart(backendItems) : [];
    setPosCart(mapped);
    posCartRef.current = mapped;
    const oid = getOrdenPedidoId(fresh, null);
    setPosOrderId(oid);
  };

  const reloadPosCartFromPedido = async (ordenId) => {
    const pedido = await backofficeApi.getPedido(ordenId);
    const backendItems = pedido?.items ?? pedido?.Items;
    const mapped = backendItems?.length ? mapBackendItemsToCart(backendItems) : [];
    setPosCart(mapped);
    posCartRef.current = mapped;
  };

  const syncPosCartSnapshot = (nextCart) => {
    const target = getPosSyncTarget();
    if (!target) return;
    const snapshot = Array.isArray(nextCart) ? nextCart : [];
    posCartRef.current = snapshot;

    void flushPosSyncBuffer();
    posSyncPendingCountRef.current += 1;
    posSyncChainRef.current = posSyncChainRef.current
      .then(async () => {
        if (target.unverified) return;
        let currentId = target.orderId;

        // Si no existe orden todavía y no hay items, no hay nada que persistir.
        if (!currentId && snapshot.length === 0) {
          setPosCommitted(true);
          return;
        }

        // Crea orden activa solo si hay items locales que persistir.
        if (!currentId && snapshot.length > 0) {
          const productos = posCartToPosOrdenProductos(snapshot);
          const data = await backofficeApi.posOrdenes({
            mesaId: Number(target.tableId),
            ordenId: undefined,
            observaciones: "",
            productos,
          });
          const newOrderId = extractPosOrdenResponseId(data, null);
          if (!newOrderId) throw new Error("No se pudo crear la orden activa en backend.");
          currentId = newOrderId;
          target.orderId = newOrderId;
          if (posSyncTargetRef.current === target) setPosOrderId(newOrderId);
        }

        if (!currentId) {
          setPosCommitted(true);
          return;
        }

        const pedido = await backofficeApi.getPedido(currentId);
        const items = posCartToPedidoItemsPayload(snapshot);

        const updateResp = await backofficeApi.updatePedido(currentId, {
          mesaId: pedido?.mesaId ?? pedido?.MesaId ?? Number(target.tableId),
          clienteId: pedido?.clienteId ?? pedido?.ClienteId ?? null,
          meseroId: pedido?.meseroId ?? pedido?.MeseroId ?? null,
          estado: pedido?.estado ?? pedido?.Estado ?? "Listo",
          estadoCocina: pedido?.estadoCocina ?? pedido?.EstadoCocina ?? "Listo",
          observaciones: pedido?.observaciones ?? pedido?.Observaciones ?? null,
          items,
        });

        if (posSyncTargetRef.current !== target) return;
        if (isPosOrdenVacioResponse(updateResp)) {
          if (snapshot.length > 0) {
                snackbar.error("No se pudo actualizar la orden; recargando desde el servidor.");
            await reloadPosCartFromMesaActiva();
            setPosCommitted(true);
            return;
          }
          await applyPosOrdenVacio();
          setPosCommitted(true);
          return;
        }

        if (posActiveOrdersRef.current.length > 1) {
          refreshPosActiveOrders().catch(() => {});
        }
        setPosCommitted(true);
      })
      .catch(async (e) => {
        if (posSyncTargetRef.current !== target) return;
        const msg = e?.message || "No se pudo actualizar la orden.";
        snackbar.error(msg);
        try {
          const currentId = target.orderId;
          if (currentId) {
            await reloadPosCartFromPedido(currentId);
          } else {
            setPosCart([]);
          }
          setPosCommitted(true);
        } catch {
          /* ignore */
        }
      })
      .finally(() => {
        posSyncPendingCountRef.current = Math.max(0, posSyncPendingCountRef.current - 1);
      });

    void posSyncChainRef.current;
  };

  const updateCartQty = (lineId, delta) => {
    if (posActionBusy) return;
    const prev = posCartRef.current;
    const item = prev.find((x) => x.lineId === lineId);
    if (!item) return;

    const isPending = !item.estado || item.estado === "Pendiente" || item.estado === "Pending";

    if (!isPending) {
      if (delta > 0) {
        // En lugar de modificar la línea bloqueada, buscamos una pendiente o creamos una nueva
        const pIdx = prev.findIndex(
          (x) =>
            Number(x.id) === Number(item.id) &&
            String(x.opcionesKey ?? "") === String(item.opcionesKey ?? "") &&
            String(x.notas ?? "").trim() === String(item.notas ?? "").trim() &&
            (!x.estado || x.estado === "Pendiente" || x.estado === "Pending")
        );
        let next = [...prev];
        if (pIdx >= 0) {
          next[pIdx] = { ...next[pIdx], qty: next[pIdx].qty + delta };
        } else {
          next.push({
            ...item,
            lineId: genPosLineId(),
            qty: delta,
            estado: "Pendiente",
          });
        }
        posCartRef.current = next;
        setPosCart(next);
        setPosCommitted(false);
        syncPosCartSnapshot(next);
        return;
      } else {
        // Bloquear disminución de productos enviados
        snackbar.error("No se puede restar un producto enviado. Anúlelo con la X si es necesario.");
        return;
      }
    }

    const newQty = Math.max(0, Number(item.qty || 0) + delta);
    if (newQty <= 0) {
      removeFromCart(lineId);
      return;
    }
    const next = prev.map((x) => (x.lineId === lineId ? { ...x, qty: newQty } : x));
    posCartRef.current = next;
    setPosCart(next);
    setPosCommitted(false);
    syncPosCartSnapshot(next);
  };

  const removeFromCart = (lineId) => {
    if (posActionBusy || saleProcessing) return;
    const item = posCartRef.current.find((x) => x.lineId === lineId);
    const isSentToKitchen = item && item.estado !== "Pendiente" && parsePosBackendLineId(lineId) !== null;

    if (isSentToKitchen) {
      if (posCancelItemPinOpen) {
        snackbar.info("Ya hay un producto pendiente de cancelación.");
        return;
      }
      setPendingCancelItemLineId(lineId);
      setPosCancelItemPinOpen(true);
      return;
    }
    executeRemoveFromCart(lineId);
  };

  const executeRemoveFromCart = (lineId) => {
    const prev = posCartRef.current;
    const next = prev.filter((item) => item.lineId !== lineId);
    if (next.length === prev.length) return;

    posCartRef.current = next;
    setPosCart(next);
    setPosCommitted(false);

    if (!posTable) {
      // Still sync if we have an order ID
      const oid = posOrderIdRef.current;
      const lineaId = parsePosBackendLineId(lineId);
      if (oid && lineaId) {
        posSyncPendingCountRef.current += 1;
        posSyncChainRef.current = posSyncChainRef.current
          .then(async () => {
            await backofficeApi.pedidoEliminarLinea(oid, lineaId);
          })
          .catch(() => {})
          .finally(() => {
            posSyncPendingCountRef.current = Math.max(0, posSyncPendingCountRef.current - 1);
          });
        void posSyncChainRef.current;
      }
      return;
    }

    const lineaId = parsePosBackendLineId(lineId);
    const ordenId = posOrderIdRef.current;

    if (!lineaId || !ordenId) {
      syncPosCartSnapshot(next);
      return;
    }

    void flushPosSyncBuffer();
    posSyncPendingCountRef.current += 1;
    posSyncChainRef.current = posSyncChainRef.current
      .then(async () => {
        const resp = await backofficeApi.pedidoEliminarLinea(ordenId, lineaId);
        if (isPosOrdenVacioResponse(resp)) {
          if (next.length === 0) {
            await applyPosOrdenVacio();
          } else {
            snackbar.error("La orden quedó vacía en el servidor; recargando.");
            await reloadPosCartFromMesaActiva();
          }
        } else {
          await reloadPosCartFromPedido(ordenId);
        }
        setPosCommitted(true);
      })
      .catch(async (e) => {
        const msg = e?.message || "No se pudo quitar el producto.";
        snackbar.error(msg);
        try {
          await reloadPosCartFromMesaActiva();
          setPosCommitted(true);
        } catch {
          /* ignore */
        }
      })
      .finally(() => {
        posSyncPendingCountRef.current = Math.max(0, posSyncPendingCountRef.current - 1);
      });

    void posSyncChainRef.current;
  };

  const confirmCancelItemWithPin = async (codigo) => {
    await posSyncChainRef.current.catch(() => {});
    const lineId = pendingCancelItemLineId;
    if (!lineId) return;

    const item = posCart.find((x) => x.lineId === lineId);
    if (!item) return;

    const lineaId = parsePosBackendLineId(lineId);
    const ordenId = posOrderIdRef.current;

    if (!lineaId || !ordenId) return;

    setPosActionBusy(true);
    setPosBusyMessage("Cancelando producto...");
    try {
      const resp = await backofficeApi.pedidoCancelarLineaConPin(ordenId, lineaId, codigo);
      const data = unwrapEnvelope(resp);
      const vacio = data?.vacio ?? data?.Vacio;

      const prev = posCartRef.current;
      const next = prev.filter((x) => x.lineId !== lineId);
      posCartRef.current = next;
      setPosCart(next);
      setPosCommitted(true);

      if (vacio) {
        await applyPosOrdenVacio();
        snackbar.success("Línea eliminada. Pedido vacío.");
      } else {
        await reloadPosCartFromPedido(ordenId);
        snackbar.success("Línea cancelada e impresa correctamente.");
      }
      setPosCancelItemPinOpen(false);
      setPendingCancelItemLineId(null);
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cancelar el producto.");
    } finally {
      setPosActionBusy(false);
      setPosBusyMessage("");
    }
  };

  const posNotasSyncTimerRef = useRef(null);
  const updateCartNotas = (lineId, notas) => {
    const next = posCartRef.current.map((item) =>
      item.lineId === lineId ? { ...item, notas: String(notas ?? "") } : item
    );
    posCartRef.current = next;
    setPosCart(next);
    setPosCommitted(false);
    if (posNotasSyncTimerRef.current) clearTimeout(posNotasSyncTimerRef.current);
    const target = getPosSyncTarget();
    posNotasSyncTimerRef.current = setTimeout(() => {
      posNotasSyncTimerRef.current = null;
      if (target && target === posSyncTargetRef.current) syncPosCartSnapshot(posCartRef.current);
    }, 500);
  };

  const posSubtotal = useMemo(() => posCart.reduce((sum, x) => sum + Number(x.price || 0) * Number(x.qty || 0), 0), [posCart]);

  useEffect(() => {
    posCartRef.current = posCart;
  }, [posCart]);

  useEffect(() => {
    posTableRef.current = posTable;
  }, [posTable]);

  const closePosView = async () => {
    void flushPosSyncBuffer();
    if (posNotasSyncTimerRef.current) {
      clearTimeout(posNotasSyncTimerRef.current);
      posNotasSyncTimerRef.current = null;
      syncPosCartSnapshot(posCartRef.current);
    }
    if (posSyncPendingCountRef.current > 0) {
      setPosBusyMessage("Finalizando sincronización…");
      setPosActionBusy(true);
      let timeout;
      const synchronized = await Promise.race([
        posSyncChainRef.current.then(() => true),
        new Promise((resolve) => { timeout = setTimeout(() => resolve(false), 8000); }),
      ]).finally(() => clearTimeout(timeout));
      if (!synchronized) {
        clearBusyUi(setPosActionBusy, setPosBusyMessage);
        snackbar.warning("La mesa todavía se está sincronizando. Intentá cerrarla de nuevo en unos segundos.");
        return;
      }
    }
    clearBusyUi(setPosActionBusy, setPosBusyMessage);
    posSyncChainRef.current = Promise.resolve();
    posSyncPendingCountRef.current = 0;
    setPosOpcionesModal({ open: false, product: null });
    setPosInlineOpcionesProduct(null);
    setPosOpenAndNotify(false);
    posTableRef.current = null;
    posSyncTargetRef.current = null;
    setPosTable(null);
    setPosOrderId(null);
    setPosCommitted(false);
    setPosCart([]);
    posCartRef.current = [];
    setPosSearch("");
    setPosCategory("");
    setPosMobileTab("products");
    setSaleModalOpen(false);
    setSaleOrdenId(null);
    setSaleModalLines([]);
    setSaleBackendTotal(null);
    setPosCancelPinOpen(false);
    setSplitOrderOpen(false);
    setPosActiveOrders([]);
    clearBusyUi(setPosActionBusy, setPosBusyMessage);
    // Refresca el listado de mesas para que se vea el cambio de estado (rojo/ocupada).
    await loadTables();
  };

  const openMoveOrderDialog = async () => {
    if (!posTable) return;
    const oid = posOrderId ?? posOrderIdRef.current;
    if (!oid) {
      snackbar.info("No hay un pedido activo para trasladar.");
      return;
    }
    setError("");
    if (posCart.length > 0) {
      try {
        await ensurePosOrderSynced();
      } catch {
        return;
      }
    }
    try {
      const data = await backofficeApi.listMesas({ page: 1, pageSize: PAGINATION.LIST_LARGE });
      const raw = data?.items || [];
      const mapped = raw.map(mapTable).sort((a, b) => {
        const z = String(a.zone || "").localeCompare(String(b.zone || ""), "es", { numeric: true });
        if (z !== 0) return z;
        return String(a.displayId || "").localeCompare(String(b.displayId || ""), "es", { numeric: true });
      });
      const free = mapped.filter((t) => t.id !== posTable.id && t.status === "Libre");
      if (free.length === 0) {
        snackbar.info("No hay mesas libres. Libera una mesa o elige otra estrategia.");
        return;
      }
      setMoveOrderCandidates(free);
      setMoveOrderTargetId(String(free[0].id));
      setMoveOrderSearch("");
      setMoveOrderSelectedZone("");
      setMoveOrderOpen(true);
    } catch (e) {
      const msg = e?.message || "No se pudo cargar mesas para el traslado.";
      snackbar.error(msg);
    }
  };

  const handleConfirmTrasladarPedido = async (e) => {
    e.preventDefault();
    if (!posTable) return;
    const destId = Number(moveOrderTargetId);
    const oid = posOrderId ?? posOrderIdRef.current;
    if (!oid || !Number.isFinite(destId) || destId === posTable.id) {
      snackbar.error("Selecciona una mesa destino válida.");
      return;
    }

    if (posActiveOrders.length > 1) {
      snackbar.warning("Solo la cuenta actual será trasladada. Las demás cuentas permanecerán en esta mesa.");
    }

    try {
      await runWithBusyUi(
        { setBusy: setPosActionBusy, setMessage: setPosBusyMessage, caption: "Trasladando pedido…" },
        async () => {
          setError("");
          if (posCart.length > 0) {
            await ensurePosOrderSynced({ manageBusy: false });
          }

          const orderId = posOrderId ?? posOrderIdRef.current;
          if (!orderId) throw new Error("No se encontró el pedido activo.");

          // Re-validar que la mesa destino siga libre
          const destRaw = await backofficeApi.getMesa(destId).catch(() => null);
          const destMapped = destRaw ? mapTable(destRaw, 0) : null;
          if (!destMapped || destMapped.status !== "Libre") {
            throw new Error(`La mesa "${destMapped?.displayId || destId}" ya no está libre. Se canceló el traslado.`);
          }

          let trasladarMessage = "";
          try {
            const env = await backofficeApi.pedidoTrasladarMesa(orderId, destId);
            trasladarMessage = (env?.message || "").trim();
          } catch (err) {
            const st = err?.status;
            if (st !== 404 && st !== 405) throw err;
            const pedido = await backofficeApi.getPedido(orderId);
            const body = buildUpdatePedidoPayloadForMesaChange(pedido, destId);
            await backofficeApi.updatePedido(orderId, body);
          }

          const [, mesaRes, ordenesActivasRaw] = await Promise.all([
            loadTables(),
            backofficeApi.getMesa(destId).catch(() => null),
            backofficeApi.getMesaOrdenesActivas(destId).catch(() => null),
          ]);

          let newTable;
          if (mesaRes) {
            newTable = mapTable(mesaRes, 0);
          } else {
            const fromList = moveOrderCandidates.find((t) => t.id === destId);
            if (!fromList) throw new Error("No se pudo cargar la mesa destino.");
            newTable = fromList;
          }

          const ordenesActivas = unwrapEnvelope(ordenesActivasRaw);
          const ordenesList = Array.isArray(ordenesActivas) ? ordenesActivas : [];
          const orderActiva = ordenesList.find((o) => getOrdenPedidoId(o, null) === orderId) || ordenesList[0] || null;
          const nextId = getOrdenPedidoId(orderActiva, orderId);
          const backendItems = getOrdenItems(orderActiva);
          let nextCart = posCartRef.current;
          if (backendItems?.length) {
            nextCart = mapBackendItemsToCart(backendItems);
          } else {
            try {
              const p = await backofficeApi.getPedido(nextId ?? orderId);
              const its = p?.items ?? p?.Items;
              if (its?.length) nextCart = mapBackendItemsToCart(its);
            } catch {
              /* mantiene carrito actual */
            }
          }

          setPosActiveOrders(ordenesList.length > 1 ? ordenesList : []);

          // Un solo bloque de estado: evita un frame con mesa nueva y carrito/pedido desalineados
          // (el efecto de carrito vacío podía dispararse mal en ese intervalo).
          posTableRef.current = newTable;
          posSyncTargetRef.current = null;
          setPosTable(newTable);
          setPosOrderId(nextId);
          setPosCart(nextCart);
          posCartRef.current = nextCart;
          setPosMobileTab("order");
          setPosCommitted(true);
          setMoveOrderOpen(false);
          setMoveOrderCandidates([]);
          setMoveOrderTargetId("");
          snackbar.success(
            trasladarMessage || `Pedido trasladado a ${newTable.zone} · ${newTable.displayId}.`,
          );
        },
      );
    } catch (err) {
      const msg = err?.message || "No se pudo trasladar el pedido.";
      snackbar.error(msg);
    }
  };


  const ensurePosOrderSynced = async ({ manageBusy = true } = {}) => {
    const tableForSync = posTableRef.current;
    if (!tableForSync) return posOrderId;
    if (manageBusy && posActionBusy) return posOrderId;

    await flushPosSyncBuffer();
    await posSyncChainRef.current.catch(() => { });
    if (posSyncTargetRef.current?.unverified) {
      throw new Error("Volvé a abrir la mesa para verificar los productos antes de continuar.");
    }

    if (manageBusy) {
      setPosBusyMessage("Sincronizando orden…");
      setPosActionBusy(true);
    }
    let currentId = posOrderId ?? posOrderIdRef.current;
    try {
      // Aseguramos que exista la orden activa (si por algún motivo no existe aún).
      if (!currentId && posCartRef.current.length > 0) {
        const productos = posCartToPosOrdenProductos(posCartRef.current);
        const data = await backofficeApi.posOrdenes({
          mesaId: Number(tableForSync.id),
          ordenId: undefined,
          observaciones: "",
          productos,
        });
        const newOrderId = extractPosOrdenResponseId(data, null);
        if (!newOrderId) throw new Error("No se pudo crear la orden activa en backend.");
        setPosOrderId(newOrderId);
        currentId = newOrderId;
      }

      if (!currentId) {
        setPosCommitted(true);
        return null;
      }

      // PUT reemplaza items: así queda 1:1 con el carrito (incluye +/-).
      const pedido = await backofficeApi.getPedido(currentId);
      const items = posCartToPedidoItemsPayload(posCartRef.current);

      const updateResp = await backofficeApi.updatePedido(currentId, {
        mesaId: pedido?.mesaId ?? pedido?.MesaId ?? Number(tableForSync.id),
        clienteId: pedido?.clienteId ?? pedido?.ClienteId ?? null,
        meseroId: pedido?.meseroId ?? pedido?.MeseroId ?? null,
        estado: pedido?.estado ?? pedido?.Estado ?? "Listo",
        estadoCocina: pedido?.estadoCocina ?? pedido?.EstadoCocina ?? "Listo",
        observaciones: pedido?.observaciones ?? pedido?.Observaciones ?? null,
        items,
      });

      const vacio = Boolean(updateResp?.vacio ?? updateResp?.Vacio);
      if (vacio) {
        setPosOrderId(null);
        setPosCart([]);
        posCartRef.current = [];
        setPosCommitted(true);
        await loadTables();
        await refreshPosTableFromBackend(tableForSync.id);
        return null;
      }

      const pedidoActualizado = await backofficeApi.getPedido(currentId).catch(() => null);
      const backendItems = getOrdenItems(pedidoActualizado);
      const syncedCart = backendItems ? mapBackendItemsToCart(backendItems) : [];
      posCartRef.current = syncedCart;
      setPosCart(syncedCart);

      setPosCommitted(true);
      await loadTables();
      if (syncedCart.length > 0) {
        try {
          await backofficeApi.patchMesaEstado(Number(tableForSync.id), "Ocupada");
        } catch {
          /* puede ya estar ocupada */
        }
      }
      await refreshPosTableFromBackend(tableForSync.id);
      return currentId;
    } catch (e) {
      const msg = e?.message || "No se pudo enviar la orden.";
      const status = e?.status;
      const normalized = normalizeApiErrorMessage(msg);
      const stockConflict = isStockShortageConflict409(status, normalized, false);
      if (status === 409 && tableForSync) {
        try {
          const pedido = await backofficeApi.getPedido(currentId);
          const backendItems = getOrdenItems(pedido);
          if (backendItems) setPosCart(mapBackendItemsToCart(backendItems));
        } catch {
          /* ignore */
        }
      }
      snackbar.error(stockConflict && !/^stock\b/i.test(msg) ? `Stock: ${msg}` : msg);
      throw e;
    } finally {
      if (manageBusy) {
        clearBusyUi(setPosActionBusy, setPosBusyMessage);
      }
    }
  };

  const openCancelPosPin = () => {
    if (!posTable || posActionBusy || saleProcessing) return;
    if (!posOrderIdRef.current) {
      snackbar.info("No había una orden activa para cancelar.");
      return;
    }
    setPosCancelPinOpen(true);
  };

  const executePosCancelarConPin = async (codigo) => {
    if (!posTable || !posOrderId) throw new Error("No hay orden para cancelar.");
    await runWithBusyUi(
      { setBusy: setPosActionBusy, setMessage: setPosBusyMessage, caption: "Cancelando pedido…" },
      async () => {
        setError("");
        await backofficeApi.posCancelarOrden(posOrderId, codigo);
        snackbar.success("Pedido cancelado.");
        setPosCancelPinOpen(false);
        const remainingOrders = await refreshPosActiveOrders();
        if (remainingOrders.length > 0) {
          await switchPosOrder(remainingOrders[0].id, true, remainingOrders);
        } else {
          snackbar.success("Mesa liberada.");
          await closePosView();
          await loadTables();
        }
      },
    );
  };

  const handleEnviarCocina = async () => {
    if (!posTable) return;
    if (posActionBusy) return;
    try {
      await runWithBusyUi(
        { setBusy: setPosActionBusy, setMessage: setPosBusyMessage, caption: "Enviando a cocina…" },
        async () => {
          if (posCart.length > 0) await ensurePosOrderSynced({ manageBusy: false });

          const activeOrderId = posOrderId ?? posOrderIdRef.current;
          if (!activeOrderId) throw new Error("No hay orden activa para enviar a cocina.");

          // Si la orden ya existía (posCart vacío), cargamos items para mantener UI sincronizada.
          if (!posCommitted && posCartRef.current.length === 0) {
            const freshRaw = await backofficeApi.getMesaOrdenActiva(posTable.id).catch(() => null);
            const fresh = unwrapEnvelope(freshRaw);
            const items = getOrdenItems(fresh);
            if (items) setPosCart(mapBackendItemsToCart(items));
            setPosCommitted(true);
          }

          const { data, message } = await backofficeApi.pedidoEnviarCocina(activeOrderId);
          const infoMsg = typeof message === "string" ? message.trim() : "";
          if (infoMsg) snackbar.info(infoMsg);
          else snackbar.success("Orden enviada a cocina.");

          await printKitchenTicketAfterEnviarCocina(data, snackbar);

          await closePosView();
        },
      );
    } catch (e) {
      const msg = e?.message || "No se pudo enviar a cocina.";
      snackbar.error(msg);
    }
  };

  const openProcesarVentaModal = async () => {
    if (!posTable) return;
    if (posActionBusy || saleProcessing) return;
    if (!isCajeroOrAdmin) {
      snackbar.error("Solo cajeros y administradores pueden procesar pagos.");
      return;
    }
    try {
      await runWithBusyUi(
        { setBusy: setPosActionBusy, setMessage: setPosBusyMessage, caption: "Preparando cobro…" },
        async () => {
          setError("");
          if (posCart.length > 0) await ensurePosOrderSynced({ manageBusy: false });

          // Si hay múltiples cuentas en la mesa, refrescar antes de cobrar para evitar
          // cobros duplicados en entornos multi-terminal donde otra terminal pudo
          // haber separado o cobrado una cuenta en el intervalo.
          if (posActiveOrdersRef.current.length > 1) {
            await refreshPosActiveOrders();
          }

          let ordenId = posOrderId ?? posOrderIdRef.current;
          let lines = posCartToModalLines(posCartRef.current);

          if (lines.length === 0) {
            const raw = await backofficeApi.getMesaOrdenActiva(posTable.id);
            const order = unwrapEnvelope(raw);
            if (!order) throw new Error("No hay orden activa para cobrar.");
            ordenId = getOrdenPedidoId(order, ordenId);
            const backendItems = getOrdenItems(order);
            if (!backendItems?.length) throw new Error("La orden no tiene productos.");
            lines = posCartToModalLines(mapBackendItemsToCart(backendItems));
          }

          if (!ordenId) throw new Error("No hay orden activa para cobrar.");

          let totalBackend = null;
          try {
            const pedido = await backofficeApi.getPedido(ordenId);
            totalBackend = getPedidoMontoNumeric(pedido);
          } catch {
            /* ignore */
          }

          setSaleModalLines(lines);
          setSaleBackendTotal(totalBackend);
          setSaleOrdenId(ordenId);
          setSaleModalOpen(true);
        },
      );
    } catch (e) {
      const msg = e?.message || "No se pudo abrir cobro.";
      snackbar.error(msg);
    }
  };

  const handleGuardarVenta = async (form) => {
    if (!posTable || !saleOrdenId) return;
    if (saleProcessingGuardRef.current) return;
    const previousAttempt = pendingPaymentRef.current;
    let paymentConfirmed = false;
    try {
      saleProcessingGuardRef.current = true;
      setSaleProcessing(true);
      setError("");
      const freshPayload = buildPagoPayload({
        ordenId: saleOrdenId,
        form,
        defaultObservaciones: "Pago POS",
      });
      const sameAttempt =
        previousAttempt?.ordenId === Number(saleOrdenId) &&
        previousAttempt.tipoPago === freshPayload.tipoPago &&
        previousAttempt.moneda === freshPayload.moneda &&
        Number(previousAttempt.montoPagado) === Number(freshPayload.montoPagado) &&
        Number(previousAttempt.descuentoMonto || 0) === Number(freshPayload.descuentoMonto || 0);
      const payload = sameAttempt ? previousAttempt : freshPayload;

      pendingPaymentRef.current = payload;
      let resp;
      try {
        resp = await backofficeApi.ventasGestionarPago(payload);
      } catch (err) {
        const st = err?.status;
        if (st !== 404 && st !== 405) throw err;
        resp = await backofficeApi.ventasProcesarPago(payload);
      }

      if (!resp) {
        snackbar.warning("El servidor no confirmó el cobro. Volvé a confirmar para verificar el mismo intento.");
        return;
      }

      paymentConfirmed = true;
      pendingPaymentRef.current = null;
      if (pagoResponseHasReciboPrintChannel(resp)) {
        const printed = await tryPrintReciboFromPagoResponse(resp);
        if (!printed) snackbar.warning("Venta procesada, pero no se pudo imprimir el recibo.");
      }

      snackbar.success("Venta procesada.");
      window.dispatchEvent(new CustomEvent("barrest-inventory-updated"));
      setSaleModalOpen(false);
      setSaleOrdenId(null);
      setSaleModalLines([]);
      setSaleBackendTotal(null);
      const remainingOrders = await refreshPosActiveOrders();
      if (remainingOrders.length > 0) {
        await switchPosOrder(remainingOrders[0].id, true, remainingOrders);
      } else {
        await closePosView();
        await loadTables();
      }
    } catch (e) {
      if (paymentConfirmed) {
        snackbar.warning("El cobro se confirmó. Actualizá la mesa para ver su estado.");
      } else if (e?.code === "NETWORK_ERROR" || e?.code === "TIMEOUT" || e?.status >= 500) {
        snackbar.warning("El cobro quedó sin confirmar. Volvé a confirmar para verificar el mismo intento.");
      } else {
        if (e?.status !== 401 && e?.status !== 403) pendingPaymentRef.current = null;
        snackbar.error(e?.message || "No se pudo registrar el pago.");
      }
    } finally {
      setSaleProcessing(false);
      saleProcessingGuardRef.current = false;
    }
  };

  const handleImprimirCuenta = async () => {
    if (!posTable) return;
    if (posActionBusy || saleProcessing) return;
    try {
      await runWithBusyUi(
        { setBusy: setPosActionBusy, setMessage: setPosBusyMessage, caption: "Cargando pre-cuenta…" },
        async () => {
          setError("");
          if (posCart.length > 0) await ensurePosOrderSynced({ manageBusy: false });
          let ordenId = posOrderId ?? posOrderIdRef.current;

          if (!ordenId) {
            const raw = await backofficeApi.getMesaOrdenActiva(posTable.id);
            const order = unwrapEnvelope(raw);
            if (!order) throw new Error("No hay orden para imprimir.");
            ordenId = getOrdenPedidoId(order, null);
          }
          if (!ordenId) throw new Error("No se encontró el ID de la orden.");
          await printTablePrecuentaPreview({
            ordenId,
            posTable,
            cartSnapshot: posCartRef.current,
            currencySymbol,
            snackbar,
          });
        }
      );
    } catch (e) {
      const msg = e?.message || "No se pudo cargar la cuenta.";
      snackbar.error(msg);
    }
  };


  useEffect(() => {
    if (!activeTableMenu) return;
    const onDocMouseDown = (e) => {
      const t = e.target;
      if (t?.closest?.("[data-table-menu-trigger]")) return;
      if (t?.closest?.("[data-table-menu]")) return;
      setActiveTableMenu(null);
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [activeTableMenu]);

  useEffect(() => {
    if (!planoFullScreen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setPlanoFullScreen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [planoFullScreen]);

  if (loading) {
    return <BackofficeStatCardsListSkeleton listRows={5} />;
  }

  if (posOpen && posTable) {
    return (
      <>
        <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-3 shadow-sm lg:h-[calc(100vh-10.5rem)]">
          {cajaAbierta === null && (
            <p role="status" className="mb-2 text-sm text-amber-800">Estado de caja sin verificar. Comprobando conexión.</p>
          )}
          {posSyncUnverified && (
            <p role="alert" className="mb-2 rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
              No se pudo confirmar el agregado. Volvé a abrir la mesa y revisá el pedido antes de repetirlo.
            </p>
          )}
          <TablePosHeaderBar
            posTable={posTable}
            posOrderId={posOrderId}
            posCartLength={posCart.length}
            posActionBusy={posActionBusy || posSyncUnverified}
            cajaAbierta={cajaAbierta}
            posCategories={posCategories}
            posCategory={posCategory}
            setPosCategory={setPosCategory}
            onReservarMesa={handleReservarMesa}
            onLiberarReserva={handleLiberarReserva}
            onOpenMoveOrder={openMoveOrderDialog}
            onOpenSplitOrder={() => setSplitOrderOpen(true)}
            onClosePosView={closePosView}
          />

          <TablePosMobileSection
            posMobileTab={posMobileTab}
            setPosMobileTab={setPosMobileTab}
            posCart={posCart}
            posOrderId={posOrderId}
            posActiveOrders={posActiveOrders}
            switchPosOrder={switchPosOrder}
            posLoading={posLoading}
            posActionBusy={posActionBusy || posSyncUnverified}
            saleProcessing={saleProcessing}
            cajaAbierta={cajaAbierta}
            isCajeroOrAdmin={isCajeroOrAdmin}
            currencySymbol={currencySymbol}
            posSubtotal={posSubtotal}
            posSearch={posSearch}
            setPosSearch={setPosSearch}
            filteredPosProducts={filteredPosProducts}
            posProductGridClass={posProductGridClass}
            posOpcionTileShell={posOpcionTileShell}
            posInlineOpcionesPick={posInlineOpcionesPick}
            posInlineOpcionesProduct={posInlineOpcionesProduct}
            pickPosInlineOpcion={pickPosInlineOpcion}
            onCloseInlineOpciones={() => setPosInlineOpcionesProduct(null)}
            addProductToCart={addProductToCart}
            updateCartNotas={updateCartNotas}
            updateCartQty={updateCartQty}
            removeFromCart={removeFromCart}
            openCancelPosPin={openCancelPosPin}
            handleImprimirCuenta={handleImprimirCuenta}
            handleEnviarCocina={handleEnviarCocina}
            openProcesarVentaModal={openProcesarVentaModal}
          />

          <TablePosDesktopSection
            posCart={posCart}
            posOrderId={posOrderId}
            posActiveOrders={posActiveOrders}
            switchPosOrder={switchPosOrder}
            posLoading={posLoading}
            posActionBusy={posActionBusy || posSyncUnverified}
            saleProcessing={saleProcessing}
            cajaAbierta={cajaAbierta}
            isCajeroOrAdmin={isCajeroOrAdmin}
            currencySymbol={currencySymbol}
            posSubtotal={posSubtotal}
            posSearch={posSearch}
            setPosSearch={setPosSearch}
            filteredPosProducts={filteredPosProducts}
            posProductGridClass={posProductGridClass}
            posOpcionTileShell={posOpcionTileShell}
            posInlineOpcionesPick={posInlineOpcionesPick}
            posInlineOpcionesProduct={posInlineOpcionesProduct}
            pickPosInlineOpcion={pickPosInlineOpcion}
            onCloseInlineOpciones={() => setPosInlineOpcionesProduct(null)}
            addProductToCart={addProductToCart}
            updateCartNotas={updateCartNotas}
            updateCartQty={updateCartQty}
            removeFromCart={removeFromCart}
            openCancelPosPin={openCancelPosPin}
            handleImprimirCuenta={handleImprimirCuenta}
            handleEnviarCocina={handleEnviarCocina}
            openProcesarVentaModal={openProcesarVentaModal}
          />
        </section>

        <PosProductOpcionesModal
          open={posOpcionesModal.open}
          product={posOpcionesModal.product}
          currencySymbol={currencySymbol}
          onClose={() => setPosOpcionesModal({ open: false, product: null })}
          onConfirm={(opcionesSeleccionadas) => {
            const p = posOpcionesModal.product;
            setPosOpcionesModal({ open: false, product: null });
            if (!p) return;
            confirmAddProductWithOpciones(p, opcionesSeleccionadas);
          }}
        />

        <PosActionLoadingOverlay
          open={Boolean(posActionBusy || saleProcessing)}
          saleProcessing={saleProcessing}
          detailMessage={posBusyMessage}
        />

        <PosProcesarVentaModal
          open={saleModalOpen}
          sessionKey={saleOrdenId ?? "sale"}
          onClose={() => {
            if (!saleProcessing) {
              setSaleModalOpen(false);
              setSaleOrdenId(null);
              setSaleModalLines([]);
              setSaleBackendTotal(null);
            }
          }}
          mesaLabel={`${String(posTable?.zone || "").toUpperCase()} | ${posTable?.displayId || ""}`}
          currencySymbol={currencySymbol}
          exchangeRate={tipoCambio ?? DEFAULT_TIPO_CAMBIO_USD}
          lines={saleModalLines}
          totalOrdenBackend={saleBackendTotal}
          busy={saleProcessing}
          onGuardar={handleGuardarVenta}
        />


        {posCancelPinOpen && (
          <CancelPedidoPinModal
            open
            onClose={() => !posActionBusy && setPosCancelPinOpen(false)}
            loading={posActionBusy}
            title="Cancelar pedido en mesa"
            message="Ingresá el PIN de autorización para cancelar la orden y liberar la mesa."
            onConfirm={executePosCancelarConPin}
          />
        )}

        {posCancelItemPinOpen && (
          <CancelPedidoPinModal
            open
            onClose={() => !posActionBusy && setPosCancelItemPinOpen(false)}
            loading={posActionBusy}
            title="Cancelar producto"
            message="Ingresá el PIN de autorización para eliminar el producto de esta orden."
            onConfirm={confirmCancelItemWithPin}
          />
        )}

        <TableMoveOrderModal
          open={moveOrderOpen}
          posTable={posTable}
          posCart={posCart}
          posSubtotal={posSubtotal}
          posActionBusy={posActionBusy}
          currencySymbol={currencySymbol}
          moveOrderCandidates={moveOrderCandidates}
          moveOrderSearch={moveOrderSearch}
          setMoveOrderSearch={setMoveOrderSearch}
          moveOrderSelectedZone={moveOrderSelectedZone}
          setMoveOrderSelectedZone={setMoveOrderSelectedZone}
          moveOrderTargetId={moveOrderTargetId}
          setMoveOrderTargetId={setMoveOrderTargetId}
          onClose={() => {
            setMoveOrderOpen(false);
            setMoveOrderCandidates([]);
          }}
          onConfirm={handleConfirmTrasladarPedido}
        />
        {splitOrderOpen && (
          <SplitOrderModal
            open={splitOrderOpen}
            onClose={() => setSplitOrderOpen(false)}
            posCart={posCart}
            posActionBusy={posActionBusy}
            onConfirmSeparar={handleSepararCuenta}
            currencySymbol={currencySymbol}
          />
        )}
      </>
    );
  }

  if (planoFullScreen && !posOpen) {
    return (
      <TablesPlanoFullscreen
        totalTables={tables.length}
        mesaStats={mesaStats}
        cajaAbierta={cajaAbierta}
        isAdmin={isAdmin}
        isEditingPlano={isEditingPlano}
        toggleEditingPlano={toggleEditingPlano}
        onReorganizarPlano={() => reorganizarPlanoRef.current?.()}
        onExitFullscreen={() => setPlanoFullScreen(false)}
        mesasPlanoList={mesasPlanoList}
        tableIllustration={tableIllustration}
        activeTableMenu={activeTableMenu}
        setActiveTableMenu={setActiveTableMenu}
        onOpenPos={openPosView}
        onOpenEdit={openEdit}
        onRequestDelete={(id) => setConfirmDeleteTable({ open: true, id })}
        onRegisterReorganizar={(fn) => { reorganizarPlanoRef.current = fn; }}
        onPositionsChange={(pos) => { latestPlanoPositionsRef.current = pos; }}
      />
    );
  }

  return (
    <div
      className={
        mesasVistaExpandida
          ? "flex h-full min-h-0 min-w-0 flex-1 flex-col gap-3 sm:gap-4"
          : "min-w-0 space-y-4"
      }
    >
      <section
        className={
          mesasVistaExpandida
            ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
            : "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        }
      >
        <div className={mesasVistaExpandida ? "shrink-0" : ""}>
          <TablesMesasStatsBar
            total={tables.length}
            libres={mesaStats.libres}
            ocupadas={mesaStats.ocupadas}
            reservadas={mesaStats.reservadas}
            cajaAbierta={cajaAbierta}
            onUbicaciones={openLocationsManager}
            onNuevaMesa={openCreate}
            layoutMode={mesasLayoutMode}
            onLayoutModeChange={setMesasLayoutMode}
            onToggleMaximize={() => setPlanoFullScreen(true)}
            enableVistaZonas={enableVistaZonas}
            enableVistaPlano={enableVistaPlano}
            isAdmin={isAdmin}
            isEditingPlano={isEditingPlano}
            onToggleEditingPlano={toggleEditingPlano}
            onReorganizarPlano={() => reorganizarPlanoRef.current?.()}
          />
        </div>

        {mesasLayoutMode === "plano" ? (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <TablesMesasFloorPlan
              tables={mesasPlanoList}
              cajaAbierta={cajaAbierta}
              isAdmin={isAdmin}
              tableIllustration={tableIllustration}
              activeTableMenu={activeTableMenu}
              setActiveTableMenu={setActiveTableMenu}
              onOpenPos={openPosView}
              onOpenEdit={openEdit}
              onRequestDelete={(id) => setConfirmDeleteTable({ open: true, id })}
              isEditingPlano={isEditingPlano}
              onRegisterReorganizar={(fn) => { reorganizarPlanoRef.current = fn; }}
              onPositionsChange={(pos) => { latestPlanoPositionsRef.current = pos; }}
            />
          </div>
        ) : (
          <TablesMesasZonesGrid
            zones={zones}
            cajaAbierta={cajaAbierta}
            isAdmin={isAdmin}
            tableIllustration={tableIllustration}
            activeTableMenu={activeTableMenu}
            setActiveTableMenu={setActiveTableMenu}
            onOpenPos={openPosView}
            onOpenEdit={openEdit}
            onRequestDelete={(id) => setConfirmDeleteTable({ open: true, id })}
          />
        )}
      </section>

      <TableFormDialog
        open={formOpen}
        form={form}
        setForm={setForm}
        saving={saving}
        locations={locations}
        onClose={() => setFormOpen(false)}
        onSave={saveTable}
      />
      <LocationsManagerDialog
        open={locationsModalOpen}
        saving={saving}
        locations={locations}
        locationForm={locationForm}
        setLocationForm={setLocationForm}
        showInactiveLocations={showInactiveLocations}
        setShowInactiveLocations={setShowInactiveLocations}
        onClose={() => setLocationsModalOpen(false)}
        onSaveLocation={saveLocation}
        onEditLocation={editLocation}
        onToggleActive={toggleLocationActive}
        onDeleteClick={(id, name) => setConfirmDeleteLocation({ open: true, id, name })}
      />
      <DetailDialog
        open={detailOpen}
        table={selectedTable}
        activeOrder={activeOrder}
        onClose={() => setDetailOpen(false)}
      />
      <ConfirmModal
        open={confirmDeleteTable.open}
        onClose={() => setConfirmDeleteTable({ open: false, id: null })}
        onConfirm={async () => {
          if (confirmDeleteTable.id) await removeTable(confirmDeleteTable.id);
        }}
        title="Eliminar mesa"
        message="¿Deseas desactivar esta mesa?"
        confirmLabel="Eliminar"
        variant="danger"
        loading={saving}
      />
      <ConfirmModal
        open={confirmDeleteLocation.open}
        onClose={() => setConfirmDeleteLocation({ open: false, id: null, name: "" })}
        onConfirm={async () => {
          if (confirmDeleteLocation.id) await removeLocation(confirmDeleteLocation.id);
        }}
        title="Eliminar ubicación"
        message={confirmDeleteLocation.name ? `¿Eliminar ubicación "${confirmDeleteLocation.name}"?` : "¿Eliminar ubicación?"}
        confirmLabel="Eliminar"
        variant="danger"
        loading={saving}
      />
    </div>
  );
}
