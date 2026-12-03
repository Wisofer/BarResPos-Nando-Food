import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { backofficeApi } from "../services/backofficeApi.js";
import { usePosRealtime } from "../hooks/usePosRealtime.js";
import { PAGINATION } from "../constants/pagination.js";
import { DEFAULT_TIPO_CAMBIO_USD } from "../utils/currency.js";
import {
  pagoResponseHasReciboPrintChannel,
  printKitchenTicketAfterEnviarCocina,
  tryPrintReciboFromPagoResponse,
} from "../utils/backofficePrint.js";
import { buildPagoPayload } from "../utils/paymentPayload.js";
import { printOrderTicket } from "../utils/orderTicketPrint.js";
import { clearBusyUi, runWithBusyUi } from "../utils/runWithBusyUi.js";
import {
  getPedidoMontoNumeric,
  isPosOrdenVacioResponse,
  mapBackendItemsToCart,
  parsePosBackendLineId,
  posCartToModalLines,
} from "../utils/posPedido.js";
import { buildDeliveryPedidoBody, mapDeliveryListRow } from "../utils/deliveryPedido.js";
import { fetchPosProductosYCategorias } from "../utils/posCatalogLoad.js";
import {
  buildOpcionesResumenLocal,
  genPosLineId,
  getSingleGrupoOpcionesForPosInline,
  normalizeOpcionesGrupos,
  normalizeOpcionesSeleccionadas,
  opcionesSeleccionadasKey,
  productoTieneOpcionesVisibles,
  calcularPreciosOpciones,
} from "../utils/productoOpciones.js";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import { useDebouncedListRefetch } from "../hooks/useDebouncedListRefetch.js";
import {
  getCachedClients,
  saveCachedClient,
  seedClientsFromPastOrders,
} from "../utils/clientStorage.js";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { isAdminUser, isCajeroUser } from "../utils/auth.js";
import { openWhatsappExternalLink, printDeliveryPrecuenta } from "./deliveryPrintHelper.js";

const EMPTY_CUSTOMER = { id: null, nombre: "", telefono: "", direccion: "", observaciones: "" };

export function useDeliveryView({ currencySymbol = "C$", exchangeRate }) {
  const snackbar = useSnackbar();
  const { user } = useAuth();
  const isAdmin = isAdminUser(user);
  const isCajeroOrAdmin = isAdmin || isCajeroUser(user);
  const tc = Number(exchangeRate) > 0 ? Number(exchangeRate) : DEFAULT_TIPO_CAMBIO_USD;

  const [openBuilder, setOpenBuilder] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState("");
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState(EMPTY_CUSTOMER);
  const [listRows, setListRows] = useState([]);
  const [listSearch, setListSearch] = useState("");
  const [listLoading, setListLoading] = useState(true);
  const [deliveryPedidoId, setDeliveryPedidoId] = useState(null);
  const deliveryPedidoIdRef = useRef(null);
  const cartRef = useRef([]);
  const customerRef = useRef(customer);
  const mountedRef = useRef(true);
  const deliverySyncChainRef = useRef(Promise.resolve());
  const deliverySyncInFlightRef = useRef(false);
  const autoSyncTimerRef = useRef(null);
  const autoSyncDirtyRef = useRef(false);
  const openBuilderRef = useRef(false);
  const showDetailRef = useRef(false);
  const detailOrderIdRef = useRef(null);
  const saleProcessingGuardRef = useRef(false);
  const pendingPaymentRef = useRef(null);
  const [deliveryCodigo, setDeliveryCodigo] = useState("");
  const [pedidoEstado, setPedidoEstado] = useState("");
  const pedidoEstadoRef = useRef(pedidoEstado);
  useEffect(() => {
    pedidoEstadoRef.current = pedidoEstado;
  }, [pedidoEstado]);

  const [actionBusy, setActionBusy] = useState(false);
  const [deliveryBusyMessage, setDeliveryBusyMessage] = useState("");
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const [deliveryOpcionesModal, setDeliveryOpcionesModal] = useState({ open: false, product: null });
  const [deliveryInlineOpcionesProduct, setDeliveryInlineOpcionesProduct] = useState(null);
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [saleModalLines, setSaleModalLines] = useState([]);
  const [saleBackendTotal, setSaleBackendTotal] = useState(null);
  const [saleProcessing, setSaleProcessing] = useState(false);
  const [detailOrder, setDetailOrder] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [cancelDeliveryPin, setCancelDeliveryPin] = useState({ open: false, row: null });
  const [cajaAbierta, setCajaAbierta] = useState(false);
  const [posCancelItemPinOpen, setPosCancelItemPinOpen] = useState(false);
  const [pendingCancelItemLineId, setPendingCancelItemLineId] = useState(null);

  const allCachedClients = useMemo(() => (customerModalOpen ? getCachedClients() : []), [customerModalOpen]);
  const clientSuggestions = useMemo(() => {
    const q = clientSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return allCachedClients
      .filter(
        (c) =>
          String(c.nombre || "").toLowerCase().includes(q) ||
          String(c.telefono || "").toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [clientSearchQuery, allCachedClients]);

  const syncCajaEstado = useCallback(async () => {
    try {
      const caja = await backofficeApi.cajaEstado();
      const abierta = Boolean(
        caja?.abierta ?? caja?.Abierta ?? String(caja?.estado ?? caja?.Estado ?? "").toLowerCase() === "abierto",
      );
      setCajaAbierta(abierta);
      return abierta;
    } catch {
      setCajaAbierta(false);
      return false;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    void syncCajaEstado();
  }, [syncCajaEstado]);

  useEffect(() => {
    const onFocus = () => void syncCajaEstado();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [syncCajaEstado]);

  useEffect(() => {
    deliveryPedidoIdRef.current = deliveryPedidoId;
  }, [deliveryPedidoId]);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    customerRef.current = customer;
  }, [customer]);

  useEffect(() => {
    openBuilderRef.current = openBuilder;
  }, [openBuilder]);

  useEffect(() => {
    showDetailRef.current = showDetail;
    detailOrderIdRef.current = detailOrder?.id ?? detailOrder?.Id ?? null;
  }, [showDetail, detailOrder]);

  const loadDeliveryList = useCallback(
    async ({ silent = false } = {}) => {
      if (!mountedRef.current) return;
      if (!silent) setListLoading(true);
      try {
        const params = { page: 1, pageSize: Math.min(PAGINATION.LIST_LARGE, 200) };
        const q = listSearch.trim();
        if (q) params.q = q;
        const data = await backofficeApi.listDeliveryPedidos(params);
        if (!mountedRef.current) return;
        const raw = data?.items ?? data?.Items ?? [];
        const mapped = raw.map(mapDeliveryListRow).filter(Boolean);
        setListRows(mapped);
        seedClientsFromPastOrders(mapped);
      } catch (e) {
        if (!mountedRef.current) return;
        if (!silent) {
          snackbar.error(e?.message || "No se pudo cargar pedidos delivery.");
          setListRows([]);
        }
      } finally {
        if (mountedRef.current && !silent) setListLoading(false);
      }
    },
    [listSearch, snackbar],
  );

  const { requestImmediateRefetch } = useDebouncedListRefetch({
    active: !openBuilder,
    debounceKey: listSearch,
    fetchList: loadDeliveryList,
    setLoading: setListLoading,
    debounceMs: 300,
  });

  const { connected: realtimeConnected } = usePosRealtime(["delivery", "caja"], () => {
    void syncCajaEstado();
    if (!openBuilderRef.current) {
      void loadDeliveryList({ silent: true });
    } else if (
      deliveryPedidoIdRef.current &&
      !autoSyncDirtyRef.current &&
      !deliverySyncInFlightRef.current &&
      !saleProcessingGuardRef.current
    ) {
      const pid = deliveryPedidoIdRef.current;
      void backofficeApi
        .getDeliveryPedido(pid)
        .then((fresh) => {
          if (!mountedRef.current || !openBuilderRef.current || deliveryPedidoIdRef.current !== pid) return;
          if (autoSyncDirtyRef.current || deliverySyncInFlightRef.current || saleProcessingGuardRef.current) return;
          const prevEstado = pedidoEstadoRef.current;
          const nextEstado = String(fresh?.estado ?? fresh?.Estado ?? "");
          applyPedidoDetail(fresh);
          if (prevEstado !== nextEstado && (nextEstado === "Pagado" || nextEstado === "Cancelado")) {
            snackbar.info(`Este pedido fue marcado como ${nextEstado} desde otro dispositivo.`);
          }
        })
        .catch(() => {});
    }
    if (showDetailRef.current && detailOrderIdRef.current) {
      const did = detailOrderIdRef.current;
      void backofficeApi
        .getPedido(did)
        .then((fresh) => {
          if (mountedRef.current && showDetailRef.current && detailOrderIdRef.current === did) {
            setDetailOrder(fresh);
          }
        })
        .catch(() => {});
    }
  });

  useEffect(() => {
    if (openBuilder) return;
    const refreshIfVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      void loadDeliveryList({ silent: true });
    };
    const timer = setInterval(refreshIfVisible, realtimeConnected ? 30000 : 5000);
    const onFocusOrVisible = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") refreshIfVisible();
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [openBuilder, loadDeliveryList, realtimeConnected]);

  const closeDeliveryBuilderToList = useCallback(() => {
    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = null;
    }
    autoSyncDirtyRef.current = false;
    requestImmediateRefetch();
    setOpenBuilder(false);
    setDeliveryInlineOpcionesProduct(null);
    setCart([]);
    cartRef.current = [];
    setCustomer(EMPTY_CUSTOMER);
    setDeliveryPedidoId(null);
    deliveryPedidoIdRef.current = null;
    setDeliveryCodigo("");
    setPedidoEstado("");
    setProducts([]);
    setCategories([]);
  }, [requestImmediateRefetch]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const categoryMatch = !category || String(p.categoriaProductoId || "") === String(category);
      if (!categoryMatch) return false;
      if (!q) return true;
      return `${p.nombre || ""} ${p.codigo || ""}`.toLowerCase().includes(q);
    });
  }, [products, category, search]);

  const subtotal = useMemo(
    () => cart.reduce((sum, x) => sum + Number(x.price || 0) * Number(x.qty || 0), 0),
    [cart],
  );

  const isPedidoBloqueado = pedidoEstado === "Pagado" || pedidoEstado === "Cancelado";

  const deliveryInlineOpcionesPick = useMemo(
    () => (deliveryInlineOpcionesProduct ? getSingleGrupoOpcionesForPosInline(deliveryInlineOpcionesProduct) : null),
    [deliveryInlineOpcionesProduct],
  );

  if (deliveryInlineOpcionesProduct && !deliveryInlineOpcionesPick) {
    setDeliveryInlineOpcionesProduct(null);
  }

  const applyPedidoDetail = (detail) => {
    const id = Number(detail?.id ?? detail?.Id);
    setDeliveryPedidoId(Number.isFinite(id) ? id : null);
    setDeliveryCodigo(String(detail?.codigo ?? detail?.Codigo ?? "").trim() || (Number.isFinite(id) ? `#${id}` : ""));
    setPedidoEstado(String(detail?.estado ?? detail?.Estado ?? ""));
    const name = detail?.clienteNombre ?? detail?.ClienteNombre ?? "";
    const tel = detail?.clienteTelefono ?? detail?.ClienteTelefono ?? "";
    const dir = detail?.clienteDireccion ?? detail?.ClienteDireccion ?? "";
    const obs = detail?.observaciones ?? detail?.Observaciones ?? "";

    let restoredId = null;
    if (name || tel) {
      const cached = getCachedClients();
      const match = cached.find(
        (c) => (tel && c.telefono === tel) || (!tel && String(c.nombre || "").trim().toLowerCase() === name.trim().toLowerCase()),
      );
      if (match) restoredId = match.id;
    }

    setCustomer({ id: restoredId, nombre: name, telefono: tel, direccion: dir, observaciones: obs });
    const items = detail?.items ?? detail?.Items ?? [];
    const mappedCart = mapBackendItemsToCart(items);
    cartRef.current = mappedCart;
    setCart(mappedCart);
  };

  const ensureCatalogLoaded = async () => {
    if (products.length > 0 && categories.length > 0) return;
    setLoading(true);
    try {
      const { products: p, categories: c } = await fetchPosProductosYCategorias(backofficeApi, PAGINATION.POS_PRODUCTOS);
      setProducts(p);
      setCategories(c);
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cargar el catalogo para delivery.");
    } finally {
      setLoading(false);
    }
  };

  const openNewDelivery = async () => {
    const ok = await syncCajaEstado();
    if (!ok) {
      snackbar.error("Caja cerrada. Abrí caja desde el menú Caja para tomar pedidos delivery.");
      return;
    }
    setOpenBuilder(true);
    setDeliveryPedidoId(null);
    deliveryPedidoIdRef.current = null;
    setDeliveryCodigo("Nuevo pedido");
    setPedidoEstado("");
    setCart([]);
    setSearch("");
    setCategory("");
    setCustomer(EMPTY_CUSTOMER);
    setDeliveryInlineOpcionesProduct(null);
    setLoading(true);
    try {
      const { products: p, categories: c } = await fetchPosProductosYCategorias(backofficeApi, PAGINATION.POS_PRODUCTOS);
      setProducts(p);
      setCategories(c);
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cargar el catalogo para delivery.");
    } finally {
      setLoading(false);
    }
  };

  const persistDelivery = async ({ manageBusy = true, silent = false } = {}) => {
    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = null;
    }
    autoSyncDirtyRef.current = false;
    if (pedidoEstadoRef.current === "Pagado" || pedidoEstadoRef.current === "Cancelado") return null;
    if (cartRef.current.length === 0 && cart.length === 0) {
      if (!silent) snackbar.info("Agrega productos para el pedido delivery.");
      return null;
    }
    if (!cajaAbierta) {
      if (!silent) snackbar.error("Caja cerrada. No se puede guardar el pedido.");
      return null;
    }
    await deliverySyncChainRef.current.catch(() => {});
    if (!mountedRef.current) return null;
    deliverySyncInFlightRef.current = true;
    if (manageBusy) {
      setDeliveryBusyMessage("Guardando pedido…");
      setActionBusy(true);
    }

    return (deliverySyncChainRef.current = deliverySyncChainRef.current
      .then(async () => {
        const currentCart = cartRef.current;
        if (currentCart.length === 0) return deliveryPedidoIdRef.current;
        const currentCustomer = customerRef.current;
        const body = buildDeliveryPedidoBody(currentCustomer, currentCart);
        const currentId = deliveryPedidoIdRef.current;
        if (!currentId) {
          const data = await backofficeApi.createDeliveryPedido(body);
          if (!mountedRef.current) return null;
          const id = Number(data?.id ?? data?.Id);
          const codigo = String(data?.codigo ?? data?.Codigo ?? "").trim();
          if (!Number.isFinite(id)) throw new Error("Respuesta inválida al crear pedido.");
          deliveryPedidoIdRef.current = id;
          setDeliveryPedidoId(id);
          setDeliveryCodigo(codigo || `#${id}`);
          setPedidoEstado(String(data?.estado ?? data?.Estado ?? "Guardado"));
          await loadDeliveryList({ silent: true });
          if (!mountedRef.current) return null;
          if (currentCustomer && (currentCustomer.nombre || currentCustomer.telefono)) {
            const saved = saveCachedClient(currentCustomer, true);
            if (saved) setCustomer(saved);
          }
          if (!silent) snackbar.success("Pedido guardado.");
          return id;
        }
        await backofficeApi.updateDeliveryPedido(currentId, body);
        if (!mountedRef.current) return null;
        const fresh = await backofficeApi.getDeliveryPedido(currentId);
        if (!mountedRef.current) return null;
        setPedidoEstado(String(fresh?.estado ?? fresh?.Estado ?? ""));
        await loadDeliveryList({ silent: true });
        if (currentCustomer && (currentCustomer.nombre || currentCustomer.telefono)) {
          const saved = saveCachedClient(currentCustomer);
          if (saved) setCustomer(saved);
        }
        if (!silent) snackbar.success("Pedido actualizado.");
        return currentId;
      })
      .catch((e) => {
        snackbar.error(e?.message || "No se pudo guardar el pedido.");
        return null;
      })
      .finally(() => {
        deliverySyncInFlightRef.current = false;
        if (manageBusy) clearBusyUi(setActionBusy, setDeliveryBusyMessage);
      }));
  };

  const scheduleDeliveryAutoSync = () => {
    if (!openBuilderRef.current) return;
    if (pedidoEstadoRef.current === "Pagado" || pedidoEstadoRef.current === "Cancelado") return;
    autoSyncDirtyRef.current = true;
    if (autoSyncTimerRef.current) clearTimeout(autoSyncTimerRef.current);
    autoSyncTimerRef.current = setTimeout(() => {
      autoSyncTimerRef.current = null;
      if (!mountedRef.current || !openBuilderRef.current) return;
      if (cartRef.current.length === 0) {
        autoSyncDirtyRef.current = false;
        return;
      }
      void persistDelivery({ manageBusy: false, silent: true });
    }, 350);
  };

  const addCartLine = (product, opcionesSeleccionadas = []) => {
    if (isPedidoBloqueado) return;
    if (!cajaAbierta) {
      snackbar.error("Caja cerrada. No se pueden agregar productos.");
      return;
    }
    const id = Number(product?.id ?? product?.Id);
    const grupos = normalizeOpcionesGrupos(product);
    const opsNorm = normalizeOpcionesSeleccionadas(opcionesSeleccionadas);
    const opsKey = opcionesSeleccionadasKey(opsNorm);
    const { sumaExtras, precioReemplazo, tieneReemplazo } = calcularPreciosOpciones(grupos, opsNorm);
    const base = Number(product?.precio ?? product?.Precio ?? 0);
    const finalPrice = (tieneReemplazo ? precioReemplazo : base) + sumaExtras;
    const resumen = buildOpcionesResumenLocal(grupos, opsNorm);
    const prev = cartRef.current;
    const idx = prev.findIndex(
      (x) =>
        Number(x.id) === id &&
        String(x.opcionesKey ?? "") === String(opsKey) &&
        String(x.notas ?? "").trim() === "" &&
        (!x.estado || x.estado === "Pendiente" || x.estado === "Pending"),
    );
    const next =
      idx >= 0
        ? prev.map((x, i) => (i === idx ? { ...x, qty: x.qty + 1 } : x))
        : [
            ...prev,
            {
              lineId: genPosLineId(),
              id,
              name: String(product?.nombre || product?.Nombre || "Producto"),
              qty: 1,
              price: finalPrice,
              notas: "",
              opcionesSeleccionadas: opsNorm,
              opcionesKey: opsKey,
              opcionesResumen: resumen,
            },
          ];
    cartRef.current = next;
    setCart(next);
    scheduleDeliveryAutoSync();
  };

  const addToCart = (product) => {
    if (isPedidoBloqueado) return;
    if (!cajaAbierta) {
      snackbar.error("Caja cerrada. No se pueden agregar productos.");
      return;
    }
    if (productoTieneOpcionesVisibles(product)) {
      if (getSingleGrupoOpcionesForPosInline(product)) {
        setDeliveryInlineOpcionesProduct(product);
        return;
      }
      setDeliveryOpcionesModal({ open: true, product });
      return;
    }
    addCartLine(product, []);
  };

  const pickDeliveryInlineOpcion = (product, grupoId, opcion) => {
    const oid = Number(opcion?.id ?? opcion?.Id);
    if (!Number.isFinite(oid) || !Number.isFinite(Number(grupoId))) return;
    setDeliveryInlineOpcionesProduct(null);
    addCartLine(product, [{ grupoId: Number(grupoId), opcionId: oid }]);
  };

  const executeRemoveCartLine = async (lineId) => {
    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = null;
    }
    autoSyncDirtyRef.current = false;
    await deliverySyncChainRef.current.catch(() => {});
    if (!mountedRef.current) return;

    const prev = cartRef.current;
    const next = prev.filter((x) => x.lineId !== lineId);
    if (next.length === prev.length) return;
    cartRef.current = next;
    setCart(next);

    const pedidoId = deliveryPedidoIdRef.current;
    if (!pedidoId) return;

    const lineaId = parsePosBackendLineId(lineId);
    deliverySyncChainRef.current = deliverySyncChainRef.current
      .then(async () => {
        if (!mountedRef.current) return;
        const currentCart = cartRef.current;
        if (lineaId) {
          const resp = await backofficeApi.deliveryEliminarLinea(pedidoId, lineaId);
          if (!mountedRef.current) return;
          if (isPosOrdenVacioResponse(resp)) {
            if (currentCart.length === 0) {
              setCart([]);
              cartRef.current = [];
            } else {
              snackbar.error("El pedido quedó vacío en el servidor; recargando.");
              const fresh = await backofficeApi.getDeliveryPedido(pedidoId);
              applyPedidoDetail(fresh);
            }
          } else {
            const fresh = await backofficeApi.getDeliveryPedido(pedidoId);
            if (!mountedRef.current) return;
            const mapped = mapBackendItemsToCart(fresh?.items ?? fresh?.Items ?? []);
            cartRef.current = mapped;
            setCart(mapped);
          }
          if (!mountedRef.current) return;
          await loadDeliveryList();
          return;
        }
        const body = buildDeliveryPedidoBody(customerRef.current, cartRef.current);
        await backofficeApi.updateDeliveryPedido(pedidoId, body);
        if (!mountedRef.current) return;
        await loadDeliveryList();
      })
      .catch((e) => {
        snackbar.error(e?.message || "No se pudo quitar el producto.");
      });
    void deliverySyncChainRef.current;
  };

  const removeCartLine = (lineId) => {
    if (isPedidoBloqueado || actionBusy || !cajaAbierta) return;
    const item = cartRef.current.find((x) => x.lineId === lineId);
    const isSentToKitchen = item && item.estado !== "Pendiente" && parsePosBackendLineId(lineId) !== null;
    if (isSentToKitchen) {
      setPendingCancelItemLineId(lineId);
      setPosCancelItemPinOpen(true);
      return;
    }
    executeRemoveCartLine(lineId);
  };

  const confirmCancelItemWithPin = async (codigo) => {
    await deliverySyncChainRef.current.catch(() => {});
    const lineId = pendingCancelItemLineId;
    if (!lineId) return;
    const lineaId = parsePosBackendLineId(lineId);
    const pedidoId = deliveryPedidoIdRef.current;
    if (!lineaId || !pedidoId) return;

    setActionBusy(true);
    setDeliveryBusyMessage("Cancelando producto...");
    try {
      const resp = await backofficeApi.pedidoCancelarLineaConPin(pedidoId, lineaId, codigo);
      const data = resp?.data ?? resp?.Data ?? resp;
      const vacio = data?.vacio ?? data?.Vacio;
      const next = cartRef.current.filter((x) => x.lineId !== lineId);
      cartRef.current = next;
      setCart(next);

      if (vacio) {
        setCart([]);
        cartRef.current = [];
        snackbar.success("Línea eliminada. Pedido vacío.");
      } else {
        const fresh = await backofficeApi.getDeliveryPedido(pedidoId);
        const mapped = mapBackendItemsToCart(fresh?.items ?? fresh?.Items ?? []);
        cartRef.current = mapped;
        setCart(mapped);
        snackbar.success("Línea cancelada e impresa correctamente.");
      }
      await loadDeliveryList();
      setPosCancelItemPinOpen(false);
      setPendingCancelItemLineId(null);
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cancelar el producto.");
    } finally {
      setActionBusy(false);
      setDeliveryBusyMessage("");
    }
  };

  const updateQty = (lineId, delta) => {
    if (isPedidoBloqueado || !cajaAbierta) return;
    const prev = cartRef.current;
    const item = prev.find((x) => x.lineId === lineId);
    if (!item) return;

    const isPending = !item.estado || item.estado === "Pendiente" || item.estado === "Pending";
    if (!isPending) {
      if (delta > 0) {
        const pIdx = prev.findIndex(
          (x) =>
            Number(x.id) === Number(item.id) &&
            String(x.opcionesKey ?? "") === String(item.opcionesKey ?? "") &&
            String(x.notas ?? "").trim() === String(item.notas ?? "").trim() &&
            (!x.estado || x.estado === "Pendiente" || x.estado === "Pending"),
        );
        const next = [...prev];
        if (pIdx >= 0) next[pIdx] = { ...next[pIdx], qty: next[pIdx].qty + delta };
        else next.push({ ...item, lineId: genPosLineId(), qty: delta, estado: "Pendiente" });
        cartRef.current = next;
        setCart(next);
        scheduleDeliveryAutoSync();
        return;
      }
      snackbar.error("No se puede restar un producto enviado. Anúlelo con la X si es necesario.");
      return;
    }

    const newQty = Math.max(0, Number(item.qty || 0) + delta);
    if (newQty <= 0) {
      removeCartLine(lineId);
      return;
    }
    const next = prev.map((x) => (x.lineId === lineId ? { ...x, qty: newQty } : x));
    cartRef.current = next;
    setCart(next);
    scheduleDeliveryAutoSync();
  };

  const changeLineNota = (lineId, val) => {
    const next = cartRef.current.map((x) => (x.lineId === lineId ? { ...x, notas: val } : x));
    cartRef.current = next;
    setCart(next);
  };

  const editSavedDelivery = async (row) => {
    if (row.estado === "Pagado" || row.estado === "Cancelado") {
      snackbar.info("Este pedido no se puede editar.");
      return;
    }
    if (!(await syncCajaEstado())) {
      snackbar.error("Caja cerrada. Abrí caja para editar pedidos delivery.");
      return;
    }
    try {
      await runWithBusyUi(
        { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Cargando pedido…" },
        async () => {
          const detail = await backofficeApi.getDeliveryPedido(row.pedidoId);
          applyPedidoDetail(detail);
          setOpenBuilder(true);
          setSearch("");
          setCategory("");
          setDeliveryInlineOpcionesProduct(null);
          await ensureCatalogLoaded();
        },
      );
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cargar el pedido.");
    }
  };

  const viewSavedDelivery = async (row) => {
    try {
      await runWithBusyUi(
        { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Cargando detalle…" },
        async () => {
          const detail = await backofficeApi.getPedido(row.pedidoId);
          setDetailOrder(detail);
          setShowDetail(true);
        },
      );
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cargar el detalle del pedido.");
    }
  };

  const openCancelDeliveryPin = (row) => {
    if (row.estado === "Pagado") {
      snackbar.info("Un pedido pagado no se cancela desde aquí.");
      return;
    }
    if (row.estado === "Cancelado") return;
    setCancelDeliveryPin({ open: true, row });
  };

  const sendDeliveryWhatsapp = async (row) => {
    if (!row?.pedidoId) return;
    if (!String(row?.customer?.telefono || "").trim()) {
      snackbar.info("El pedido no tiene teléfono de cliente.");
      return;
    }
    try {
      await runWithBusyUi(
        { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Preparando WhatsApp…" },
        async () => {
          const resp = await backofficeApi.deliveryPedidoWhatsappLink(row.pedidoId);
          const waLink = resp?.waLink ?? resp?.WaLink ?? resp?.data?.waLink ?? resp?.data?.WaLink;
          if (!waLink) throw new Error("No se pudo obtener el enlace de WhatsApp desde el servidor.");
          openWhatsappExternalLink(waLink, snackbar);
        },
      );
    } catch (e) {
      snackbar.error(e?.message || "No se pudo generar el ticket de WhatsApp.");
    }
  };

  const executeDeliveryCancelConPin = async (codigo) => {
    const row = cancelDeliveryPin.row;
    if (!row?.pedidoId) throw new Error("Pedido no seleccionado.");
    await runWithBusyUi(
      { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Cancelando pedido…" },
      async () => {
        await backofficeApi.deliveryPedidoCancelar(row.pedidoId, codigo);
        snackbar.success("Pedido cancelado.");
        setCancelDeliveryPin({ open: false, row: null });
        await loadDeliveryList();
      },
    );
  };

  const handleCancelar = () => {
    if (deliveryPedidoIdRef.current) {
      snackbar.info("Este pedido ya está guardado. Usá la lista para cancelarlo o seguí editando.");
      return;
    }
    if (!window.confirm("¿Estás seguro de descartar el borrador?")) return;
    setCart([]);
    setCustomer(EMPTY_CUSTOMER);
    snackbar.info("Borrador limpiado.");
  };

  const handleImprimirCuenta = async () => {
    if (cart.length === 0) {
      snackbar.info("No hay productos para imprimir.");
      return;
    }
    try {
      await runWithBusyUi(
        { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Imprimiendo cuenta…" },
        async () => {
          const pid = await persistDelivery({ manageBusy: false });
          if (!pid) return;
          await printDeliveryPrecuenta({ pid, cart, customer, currencySymbol, snackbar });
        },
      );
    } catch (e) {
      snackbar.error(e?.message || "No se pudo imprimir la cuenta.");
    }
  };

  const handleEnviarCocina = async () => {
    if (cart.length === 0) {
      snackbar.info("Agrega productos para enviar a cocina.");
      return;
    }
    if (isPedidoBloqueado) return;
    try {
      await runWithBusyUi(
        { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Enviando a cocina…" },
        async () => {
          const pid = await persistDelivery({ manageBusy: false });
          if (!pid) return;
          const { data, message } = await backofficeApi.deliveryPedidoEnviarCocina(pid);
          if (!mountedRef.current) return;
          const infoMsg = typeof message === "string" ? message.trim() : "";
          if (infoMsg) snackbar.info(infoMsg);
          else snackbar.success("Pedido enviado a cocina.");
          await printKitchenTicketAfterEnviarCocina(data, snackbar);
          closeDeliveryBuilderToList();
          await loadDeliveryList();
        },
      );
    } catch (e) {
      if (!mountedRef.current) return;
      snackbar.error(e?.message || "No se pudo enviar a cocina.");
    }
  };

  const handleGuardar = async () => {
    const pid = await persistDelivery();
    if (pid) {
      closeDeliveryBuilderToList();
      setDeliveryPedidoId(null);
      deliveryPedidoIdRef.current = null;
      setDeliveryCodigo("");
      setPedidoEstado("");
      setCart([]);
      setCustomer(EMPTY_CUSTOMER);
    }
  };

  const handleProcesarOrden = async () => {
    if (cart.length === 0) {
      snackbar.info("Agrega productos para procesar la orden.");
      return;
    }
    if (isPedidoBloqueado) return;
    try {
      await runWithBusyUi(
        { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Preparando cobro…" },
        async () => {
          const pid = await persistDelivery({ manageBusy: false });
          if (!pid) return;
          const detail = await backofficeApi.getDeliveryPedido(pid);
          if (!mountedRef.current) return;
          const rawItems = detail?.items ?? detail?.Items;
          const lineCart = Array.isArray(rawItems) && rawItems.length > 0 ? mapBackendItemsToCart(rawItems) : cart;
          setSaleModalLines(posCartToModalLines(lineCart));
          setSaleBackendTotal(getPedidoMontoNumeric(detail));
          setSaleModalOpen(true);
        },
      );
    } catch (e) {
      if (!mountedRef.current) return;
      snackbar.error(e?.message || "No se pudo abrir el cobro.");
    }
  };

  const handleGuardarVenta = async (form) => {
    await deliverySyncChainRef.current.catch(() => {});
    const pid = deliveryPedidoIdRef.current;
    if (!pid || saleProcessingGuardRef.current) return;
    saleProcessingGuardRef.current = true;
    setSaleProcessing(true);
    const previousAttempt = pendingPaymentRef.current;
    try {
      const freshPayload = buildPagoPayload({ ordenId: pid, form, defaultObservaciones: "Pago delivery" });
      const sameAttempt =
        previousAttempt?.ordenId === Number(pid) &&
        previousAttempt.tipoPago === freshPayload.tipoPago &&
        previousAttempt.moneda === freshPayload.moneda &&
        Number(previousAttempt.montoPagado) === Number(freshPayload.montoPagado) &&
        Number(previousAttempt.descuentoMonto || 0) === Number(freshPayload.descuentoMonto || 0);
      const payload = sameAttempt ? previousAttempt : freshPayload;
      pendingPaymentRef.current = payload;
      let resp;
      try {
        resp = await backofficeApi.deliveryPedidoGestionarPago(pid, payload);
      } catch (err) {
        if (err?.status !== 404 && err?.status !== 405) throw err;
        resp = await backofficeApi.deliveryPedidoProcesarPago(pid, payload);
      }
      if (!resp) {
        snackbar.warning("El servidor no confirmó el cobro. Volvé a confirmar para verificar el mismo intento.");
        return;
      }

      pendingPaymentRef.current = null;
      if (!mountedRef.current) return;
      if (pagoResponseHasReciboPrintChannel(resp)) {
        const printed = await tryPrintReciboFromPagoResponse(resp);
        if (!printed) snackbar.warning("Venta procesada, pero no se pudo imprimir el recibo.");
      }
      snackbar.success("Venta procesada.");
      window.dispatchEvent(new CustomEvent("barrest-inventory-updated"));
      setSaleModalOpen(false);
      setSaleBackendTotal(null);
      requestImmediateRefetch();
      setOpenBuilder(false);
      setDeliveryPedidoId(null);
      deliveryPedidoIdRef.current = null;
      setDeliveryCodigo("");
      setPedidoEstado("");
      setCart([]);
    } catch (e) {
      if (!mountedRef.current) return;
      if (e?.code === "NETWORK_ERROR" || e?.code === "TIMEOUT" || e?.status >= 500) {
        snackbar.warning("El cobro quedó sin confirmar. Volvé a confirmar para verificar el mismo intento.");
      } else {
        if (e?.status !== 401 && e?.status !== 403) pendingPaymentRef.current = null;
        snackbar.error(e?.message || "No se pudo registrar el pago.");
      }
    } finally {
      saleProcessingGuardRef.current = false;
      if (mountedRef.current) setSaleProcessing(false);
    }
  };

  const printDeliveryFromDetail = async (detail) => {
    if (!detail) return;
    setActionBusy(true);
    try {
      await printOrderTicket({ order: detail, currencySymbol, snackbar });
    } catch (e) {
      snackbar.error(e?.message || "No se pudo imprimir el ticket.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSelectCachedClient = (c) => {
    const nextCustomer = {
      id: c.id,
      nombre: c.nombre || "",
      telefono: c.telefono || "",
      direccion: c.direccion || "",
      observaciones: c.observaciones || "",
    };
    customerRef.current = nextCustomer;
    setCustomer(nextCustomer);
    setClientSearchQuery("");
    setCustomerModalOpen(false);
    snackbar.success(`Cliente "${c.nombre}" seleccionado.`);
    if (deliveryPedidoIdRef.current || cartRef.current.length > 0) {
      scheduleDeliveryAutoSync();
    }
  };

  const handleSaveCustomerModal = () => {
    let savedClient = null;
    if (customer && (customer.nombre || customer.telefono)) {
      const saved = saveCachedClient(customer);
      if (saved) {
        savedClient = saved;
        customerRef.current = saved;
        setCustomer(saved);
      }
    }
    setCustomerModalOpen(false);
    if (savedClient) snackbar.success("Datos de cliente guardados.");
    else if (!customer.nombre && !customer.telefono) snackbar.info("Completá nombre o teléfono para guardar el cliente.");
    else snackbar.info("El cliente ya existía en caché.");
    if (deliveryPedidoIdRef.current || cartRef.current.length > 0) {
      scheduleDeliveryAutoSync();
    }
  };

  return {
    isAdmin,
    isCajeroOrAdmin,
    tc,
    openBuilder,
    loading,
    search,
    setSearch,
    categories,
    category,
    setCategory,
    cart,
    customer,
    setCustomer,
    listRows,
    listSearch,
    setListSearch,
    listLoading,
    deliveryPedidoId,
    deliveryCodigo,
    pedidoEstado,
    actionBusy,
    deliveryBusyMessage,
    customerModalOpen,
    setCustomerModalOpen,
    clientSearchQuery,
    setClientSearchQuery,
    clientSuggestions,
    deliveryOpcionesModal,
    setDeliveryOpcionesModal,
    deliveryInlineOpcionesProduct,
    setDeliveryInlineOpcionesProduct,
    deliveryInlineOpcionesPick,
    saleModalOpen,
    setSaleModalOpen,
    saleModalLines,
    saleBackendTotal,
    saleProcessing,
    detailOrder,
    setDetailOrder,
    showDetail,
    setShowDetail,
    cancelDeliveryPin,
    setCancelDeliveryPin,
    cajaAbierta,
    posCancelItemPinOpen,
    setPosCancelItemPinOpen,
    filteredProducts,
    subtotal,
    isPedidoBloqueado,
    closeDeliveryBuilderToList,
    openNewDelivery,
    addCartLine,
    addToCart,
    pickDeliveryInlineOpcion,
    removeCartLine,
    confirmCancelItemWithPin,
    updateQty,
    changeLineNota,
    editSavedDelivery,
    viewSavedDelivery,
    openCancelDeliveryPin,
    sendDeliveryWhatsapp,
    executeDeliveryCancelConPin,
    handleCancelar,
    handleImprimirCuenta,
    handleEnviarCocina,
    handleGuardar,
    handleProcesarOrden,
    handleGuardarVenta,
    printDeliveryFromDetail,
    handleSelectCachedClient,
    handleSaveCustomerModal,
  };
}
