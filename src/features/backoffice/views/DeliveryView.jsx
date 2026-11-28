import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { backofficeApi } from "../services/backofficeApi.js";
import { usePosRealtime } from "../hooks/usePosRealtime.js";
import { PosProductOpcionesModal } from "../components/PosProductOpcionesModal.jsx";
import { PosProcesarVentaModal } from "../components/PosProcesarVentaModal.jsx";
import { PosActionLoadingOverlay } from "../components/PosActionLoadingOverlay.jsx";
import { CancelPedidoPinModal } from "../components/CancelPedidoPinModal.jsx";
import { DeliveryListSection } from "../delivery/DeliveryListSection.jsx";
import { DeliveryCartPanel } from "../delivery/DeliveryCartPanel.jsx";
import { DeliveryProductPicker } from "../delivery/DeliveryProductPicker.jsx";
import { DeliveryCustomerModal } from "../delivery/DeliveryCustomerModal.jsx";
import { PAGINATION } from "../constants/pagination.js";
import { DEFAULT_TIPO_CAMBIO_USD, formatCurrency } from "../utils/currency.js";
import {
  PRECUENTA_PRINT_READY_INFO,
  openBackendPrintUrl,
  pagoResponseHasReciboPrintChannel,
  printKitchenTicketAfterEnviarCocina,
  tryPrintPrecuentaFromPayload,
  tryPrintReciboFromPagoResponse,
} from "../utils/backofficePrint.js";
import { buildPagoPayload } from "../utils/paymentPayload.js";
import { OrderDetailPanel } from "../components/orders/OrderDetailPanel.jsx";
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

export function DeliveryView({ currencySymbol = "C$", exchangeRate }) {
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
  const [customer, setCustomer] = useState({ id: null, nombre: "", telefono: "", direccion: "", observaciones: "" });
  const [listRows, setListRows] = useState([]);
  const [listSearch, setListSearch] = useState("");
  const [listLoading, setListLoading] = useState(true);
  const [deliveryPedidoId, setDeliveryPedidoId] = useState(null);
  const deliveryPedidoIdRef = useRef(null);
  const cartRef = useRef([]);
  const customerRef = useRef(customer);
  const mountedRef = useRef(true);
  const deliverySyncChainRef = useRef(Promise.resolve());
  const saleProcessingGuardRef = useRef(false);
  const [deliveryCodigo, setDeliveryCodigo] = useState("");
  const [pedidoEstado, setPedidoEstado] = useState("");
  const pedidoEstadoRef = useRef(pedidoEstado);
  useEffect(() => { pedidoEstadoRef.current = pedidoEstado; }, [pedidoEstado]);
  const [actionBusy, setActionBusy] = useState(false);
  const [deliveryBusyMessage, setDeliveryBusyMessage] = useState("");
  const [customerModalOpen, setCustomerModalOpen] = useState(false);

  const [clientSearchQuery, setClientSearchQuery] = useState("");

  const allCachedClients = useMemo(() => {
    if (!customerModalOpen) return [];
    return getCachedClients();
  }, [customerModalOpen]);

  const clientSuggestions = useMemo(() => {
    const q = clientSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return allCachedClients.filter(c =>
      String(c.nombre || "").toLowerCase().includes(q) ||
      String(c.telefono || "").toLowerCase().includes(q)
    ).slice(0, 5);
  }, [clientSearchQuery, allCachedClients]);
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


  const syncCajaEstado = useCallback(async () => {
    try {
      const caja = await backofficeApi.cajaEstado();
      const abierta = Boolean(
        caja?.abierta ?? caja?.Abierta ?? (String(caja?.estado ?? caja?.Estado ?? "").toLowerCase() === "abierto")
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
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    void syncCajaEstado();
  }, [syncCajaEstado]);

  useEffect(() => {
    const onFocus = () => {
      void syncCajaEstado();
    };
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

  const loadDeliveryList = useCallback(async ({ silent = false } = {}) => {
    if (!mountedRef.current) return;
    if (!silent) setListLoading(true);
    try {
      const params = {
        page: 1,
        pageSize: Math.min(PAGINATION.LIST_LARGE, 200),
      };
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
  }, [listSearch, snackbar]);

  const { requestImmediateRefetch } = useDebouncedListRefetch({
    active: !openBuilder,
    debounceKey: listSearch,
    fetchList: loadDeliveryList,
    setLoading: setListLoading,
    debounceMs: 300,
  });

  const { connected: realtimeConnected } = usePosRealtime(["delivery", "caja"], () => {
    if (!openBuilder) {
      void loadDeliveryList({ silent: true });
    }
    void syncCajaEstado();
  });

  // Refresco automático silencioso en la lista de Delivery (30s con SignalR activo, 5s como respaldo sin socket)
  useEffect(() => {
    if (openBuilder) return;
    const refreshIfVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      void loadDeliveryList({ silent: true });
    };
    const timer = setInterval(refreshIfVisible, realtimeConnected ? 30000 : 5000);
    const onFocusOrVisible = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        refreshIfVisible();
      }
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
    requestImmediateRefetch();
    setOpenBuilder(false);
    setDeliveryInlineOpcionesProduct(null);
    setCart([]);
    cartRef.current = [];
    setCustomer({ id: null, nombre: "", telefono: "", direccion: "", observaciones: "" });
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
    [cart]
  );

  const isPedidoBloqueado = pedidoEstado === "Pagado" || pedidoEstado === "Cancelado";

  const deliveryProductGridClass =
    "grid auto-rows-min grid-cols-2 gap-2 overflow-auto content-start items-stretch sm:grid-cols-3";
  /** Solo selector de opciones (sin imagen de producto). */
  const deliveryOpcionTileShell =
    "flex min-h-[96px] w-full flex-col justify-end gap-0.5 rounded-lg border border-slate-200/90 bg-gradient-to-b from-slate-200 to-slate-500 px-2.5 py-2.5 text-left text-[10px] font-bold leading-tight text-white shadow sm:min-h-[104px] [text-shadow:0_0_6px_rgba(255,255,255,0.35),0_1px_2px_rgba(0,0,0,0.08),0_0_1px_rgba(255,255,255,0.4)]";

  const deliveryInlineOpcionesPick = useMemo(
    () => (deliveryInlineOpcionesProduct ? getSingleGrupoOpcionesForPosInline(deliveryInlineOpcionesProduct) : null),
    [deliveryInlineOpcionesProduct]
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
      const match = cached.find(c => 
        (tel && c.telefono === tel) || 
        (!tel && String(c.nombre || "").trim().toLowerCase() === name.trim().toLowerCase())
      );
      if (match) restoredId = match.id;
    }

    setCustomer({
      id: restoredId,
      nombre: name,
      telefono: tel,
      direccion: dir,
      observaciones: obs,
    });
    const items = detail?.items ?? detail?.Items ?? [];
    const mappedCart = mapBackendItemsToCart(items);
    cartRef.current = mappedCart;
    setCart(mappedCart);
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
    setCustomer({ id: null, nombre: "", telefono: "", direccion: "", observaciones: "" });
    setDeliveryInlineOpcionesProduct(null);
    setLoading(true);
    try {
      const { products: p, categories: c } = await fetchPosProductosYCategorias(
        backofficeApi,
        PAGINATION.POS_PRODUCTOS
      );
      setProducts(p);
      setCategories(c);
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cargar el catalogo para delivery.");
    } finally {
      setLoading(false);
    }
  };

  const ensureCatalogLoaded = async () => {
    if (products.length > 0 && categories.length > 0) return;
    setLoading(true);
    try {
      const { products: p, categories: c } = await fetchPosProductosYCategorias(
        backofficeApi,
        PAGINATION.POS_PRODUCTOS
      );
      setProducts(p);
      setCategories(c);
    } catch (e) {
      snackbar.error(e?.message || "No se pudo cargar el catalogo para delivery.");
    } finally {
      setLoading(false);
    }
  };

  const persistDelivery = async ({ manageBusy = true } = {}) => {
    if (pedidoEstadoRef.current === "Pagado" || pedidoEstadoRef.current === "Cancelado") return null;
    if (cartRef.current.length === 0 && cart.length === 0) {
      snackbar.info("Agrega productos para el pedido delivery.");
      return null;
    }
    if (!cajaAbierta) {
      snackbar.error("Caja cerrada. No se puede guardar el pedido.");
      return null;
    }
    await deliverySyncChainRef.current.catch(() => {});
    if (!mountedRef.current) return null;
    if (manageBusy) {
      setDeliveryBusyMessage("Guardando pedido…");
      setActionBusy(true);
    }

    return deliverySyncChainRef.current = deliverySyncChainRef.current
      .then(async () => {
        const currentCart = cartRef.current;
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
          await loadDeliveryList();
          if (!mountedRef.current) return null;
          if (currentCustomer && (currentCustomer.nombre || currentCustomer.telefono)) {
            const saved = saveCachedClient(currentCustomer, true);
            if (saved) setCustomer(saved);
          }
          snackbar.success("Pedido guardado.");
          return id;
        }
        await backofficeApi.updateDeliveryPedido(currentId, body);
        if (!mountedRef.current) return null;
        const fresh = await backofficeApi.getDeliveryPedido(currentId);
        if (!mountedRef.current) return null;
        setPedidoEstado(String(fresh?.estado ?? fresh?.Estado ?? ""));
        await loadDeliveryList();
        if (currentCustomer && (currentCustomer.nombre || currentCustomer.telefono)) {
          const saved = saveCachedClient(currentCustomer);
          if (saved) setCustomer(saved);
        }
        snackbar.success("Pedido actualizado.");
        return currentId;
      })
      .catch((e) => {
        snackbar.error(e?.message || "No se pudo guardar el pedido.");
        return null;
      })
      .finally(() => {
        if (manageBusy) {
          clearBusyUi(setActionBusy, setDeliveryBusyMessage);
        }
      });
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
        Number(x.id) === id && String(x.opcionesKey ?? "") === String(opsKey) && String(x.notas ?? "").trim() === "" &&
        (!x.estado || x.estado === "Pendiente" || x.estado === "Pending")
    );
    let next;
    if (idx >= 0) {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
      next = copy;
    } else {
      next = [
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
    }
    cartRef.current = next;
    setCart(next);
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

  const executeRemoveCartLine = (lineId) => {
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
            const freshItems = fresh?.items ?? fresh?.Items ?? [];
            const mapped = mapBackendItemsToCart(freshItems);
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

  const confirmCancelItemWithPin = async (codigo) => {
    await deliverySyncChainRef.current.catch(() => {});
    const lineId = pendingCancelItemLineId;
    if (!lineId) return;

    const item = cartRef.current.find((x) => x.lineId === lineId);
    if (!item) return;

    const lineaId = parsePosBackendLineId(lineId);
    const pedidoId = deliveryPedidoIdRef.current;

    if (!lineaId || !pedidoId) return;

    setActionBusy(true);
    setDeliveryBusyMessage("Cancelando producto...");
    try {
      const resp = await backofficeApi.pedidoCancelarLineaConPin(pedidoId, lineaId, codigo);
      const data = resp?.data ?? resp?.Data ?? resp;
      const vacio = data?.vacio ?? data?.Vacio;
      
      const prev = cartRef.current;
      const next = prev.filter((x) => x.lineId !== lineId);
      cartRef.current = next;
      setCart(next);

      if (vacio) {
        setCart([]);
        cartRef.current = [];
        snackbar.success("Línea eliminada. Pedido vacío.");
      } else {
        const fresh = await backofficeApi.getDeliveryPedido(pedidoId);
        const freshItems = fresh?.items ?? fresh?.Items ?? [];
        const mapped = mapBackendItemsToCart(freshItems);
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
    if (isPedidoBloqueado) return;
    if (!cajaAbierta) return;
    const prev = cartRef.current;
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
        cartRef.current = next;
        setCart(next);
        return;
      } else {
        // Bloquear disminución de productos enviados
        snackbar.error("No se puede restar un producto enviado. Anúlelo con la X si es necesario.");
        return;
      }
    }

    const newQty = Math.max(0, Number(item.qty || 0) + delta);
    if (newQty <= 0) {
      removeCartLine(lineId);
      return;
    }
    const next = prev.map((x) => (x.lineId === lineId ? { ...x, qty: newQty } : x));
    cartRef.current = next;
    setCart(next);
  };

  const editSavedDelivery = async (row) => {
    if (row.estado === "Pagado" || row.estado === "Cancelado") {
      snackbar.info("Este pedido no se puede editar.");
      return;
    }
    const ok = await syncCajaEstado();
    if (!ok) {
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
    const phone = String(row?.customer?.telefono || "").trim();
    if (!phone) {
      snackbar.info("El pedido no tiene teléfono de cliente.");
      return;
    }
    try {
      await runWithBusyUi(
        { setBusy: setActionBusy, setMessage: setDeliveryBusyMessage, caption: "Preparando WhatsApp…" },
        async () => {
          const resp = await backofficeApi.deliveryPedidoWhatsappLink(row.pedidoId);
          const waLink = resp?.waLink ?? resp?.WaLink ?? resp?.data?.waLink ?? resp?.data?.WaLink;
          if (!waLink) {
            throw new Error("No se pudo obtener el enlace de WhatsApp desde el servidor.");
          }

          // Usar shell.openExternal de Electron para abrir enlaces externos
          if (window.electronAPI?.openExternal) {
            window.electronAPI.openExternal(waLink);
            snackbar.success("Abriendo WhatsApp.");
          } else {
            // Fallback a window.open si no está en Electron
            const win = window.open(waLink, "_blank", "noopener,noreferrer");
            if (!win) {
              snackbar.error("Permite ventanas emergentes para abrir WhatsApp.");
              return;
            }
            snackbar.success("Abriendo WhatsApp.");
          }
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
    setCustomer({ id: null, nombre: "", telefono: "", direccion: "", observaciones: "" });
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
          await printDeliveryPrecuenta(pid);
        },
      );
    } catch (e) {
      snackbar.error(e?.message || "No se pudo imprimir la cuenta.");
    }
  };

  const printDeliveryPrecuenta = async (pid) => {
    try {
      const pre = await backofficeApi.deliveryPedidoPrecuenta(pid);
      if (await tryPrintPrecuentaFromPayload(pre)) {
        snackbar.info(PRECUENTA_PRINT_READY_INFO);
        return true;
      }
    } catch (err) {
      if (err?.message === "CANCEL_BY_USER") return false;
    }

    // Fallback: generar ticket local
    const companyName = (() => { try { return localStorage.getItem("pos_app_name") || "BarRestPOS"; } catch { return "BarRestPOS"; } })();
    const hasLogo = (() => { try { return !!localStorage.getItem("pos_logo_url"); } catch { return false; } })();
    const logoLine = hasLogo ? `       [LOGO]` : `       ${companyName}`;
    const fechaLocal = new Date().toLocaleString("es-NI", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
    const lines = posCartToModalLines(cart);
    const total = lines.reduce((s, x) => s + x.lineTotal, 0);
    const sym = currencySymbol;
    const customerName = String(customer?.nombre ?? "").trim();
    const customerPhone = String(customer?.telefono ?? "").trim();
    const customerDir = String(customer?.direccion ?? "").trim();
    const customerObs = String(customer?.observaciones ?? "").trim();
    let customerBlock = "";
    if (customerName || customerPhone) {
      customerBlock += `\nCLIENTE: ${customerName}`;
      if (customerPhone) customerBlock += `\nTEL:     ${customerPhone}`;
      if (customerDir) customerBlock += `\nDIR:     ${customerDir}`;
      if (customerObs) customerBlock += `\nOBS:     ${customerObs}`;
      customerBlock += "\n------------------------------------------------";
    }
    let fallbackText = `${logoLine}\n       ${companyName}\n------------------------------------------------\nCOMANDA: Delivery #${pid}\nFECHA:  ${fechaLocal}${customerBlock}\nCANT PRODUCTO                PRECIO\n------------------------------------------------\n`;
    lines.forEach(x => {
      fallbackText += `${String(x.qty).padEnd(6)}${String(x.name).substring(0,25).padEnd(28)}${formatCurrency(x.lineTotal, sym).padStart(14)}\n`;
    });
    fallbackText += `------------------------------------------------\nTOTAL:                                ${formatCurrency(total, sym).padStart(14)}\n------------------------------------------------\n       Comanda Delivery\n       ${fechaLocal}`;

    window.dispatchEvent(
      new CustomEvent("show-ticket-preview", {
        detail: {
          text: fallbackText,
          onConfirmPrint: async () => {
            const printed = await openBackendPrintUrl(`/api/v1/impresion/comanda/${pid}`);
            if (printed) snackbar.success("Enviado a la impresora física.");
            else snackbar.warning("No se pudo imprimir. Verifique la impresora.");
          },
          onCancelPrint: () => {},
        },
      })
    );
    return true;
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
      setCustomer({ id: null, nombre: "", telefono: "", direccion: "", observaciones: "" });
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
          const lineCart =
            Array.isArray(rawItems) && rawItems.length > 0 ? mapBackendItemsToCart(rawItems) : cart;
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
    if (!pid) return;
    if (saleProcessingGuardRef.current) return;
    saleProcessingGuardRef.current = true;
    setSaleProcessing(true);
    try {
      const payload = buildPagoPayload({
        ordenId: pid,
        form,
        defaultObservaciones: "Pago delivery",
      });

      let resp;
      try {
        resp = await backofficeApi.deliveryPedidoGestionarPago(pid, payload);
      } catch (err) {
        const st = err?.status;
        if (st !== 404 && st !== 405) throw err;
        resp = await backofficeApi.deliveryPedidoProcesarPago(pid, payload);
      }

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
      snackbar.error(e?.message || "No se pudo registrar el pago.");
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

  const deliveryBusyOverlay = (
    <PosActionLoadingOverlay
      open={Boolean(actionBusy || saleProcessing)}
      saleProcessing={saleProcessing}
      detailMessage={deliveryBusyMessage}
    />
  );

  if (showDetail && detailOrder) {
    return (
      <>
        {deliveryBusyOverlay}
        <OrderDetailPanel
          detailOrder={detailOrder}
          isAdmin={isAdmin}
          busyAction={actionBusy}
          currencySymbol={currencySymbol}
          onBack={() => {
            setShowDetail(false);
            setDetailOrder(null);
          }}
          onPrint={() => void printDeliveryFromDetail(detailOrder)}
        />
      </>
    );
  }

  if (!openBuilder) {
    return (
      <>
        {deliveryBusyOverlay}
        <DeliveryListSection
          cajaAbierta={cajaAbierta}
          listSearch={listSearch}
          setListSearch={setListSearch}
          listLoading={listLoading}
          listRows={listRows}
          actionBusy={actionBusy}
          currencySymbol={currencySymbol}
          isCajeroOrAdmin={isCajeroOrAdmin}
          onNewDelivery={openNewDelivery}
          onViewDelivery={viewSavedDelivery}
          onEditDelivery={editSavedDelivery}
          onSendWhatsapp={sendDeliveryWhatsapp}
          onOpenCancelPin={openCancelDeliveryPin}
          cancelDeliveryPin={cancelDeliveryPin}
          onCloseCancelPin={() => !actionBusy && setCancelDeliveryPin({ open: false, row: null })}
          onConfirmCancelPin={executeDeliveryCancelConPin}
        />
      </>
    );
  }

  return (
    <>
      {deliveryBusyOverlay}
      <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-3 shadow-sm lg:h-[calc(100vh-10.5rem)]">
        {!cajaAbierta && (
          <div
            className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
            role="status"
          >
            <strong className="font-semibold">Caja cerrada.</strong> No podés agregar productos ni guardar. Abrí caja (menú
            Caja) o volvé al listado.
          </div>
        )}
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-800">
                DELIVERY | {deliveryCodigo || "Pedido"}
                {customer?.nombre && (
                  <span className="text-slate-500 font-normal text-xs sm:text-sm"> — Cliente: {customer.nombre}</span>
                )}
              </h2>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                  cajaAbierta ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                }`}
              >
                Caja {cajaAbierta ? "abierta" : "cerrada"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">Seleccioná productos para este pedido.</p>
            {pedidoEstado ? <p className="mt-0.5 text-[11px] font-medium text-slate-600">Estado: {pedidoEstado}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCustomerModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Cliente
            </button>
            <button
              type="button"
              onClick={() => closeDeliveryBuilderToList()}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm px-3 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-white hover:shadow-md transition-all duration-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a delivery
            </button>
          </div>
        </div>

        <div className="mb-3 overflow-x-auto rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm p-2 shadow-sm">
          <div className="flex w-max min-w-full gap-2">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-[11px] font-bold transition-all duration-200 ${!category ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            >
              TODOS
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(String(c.id))}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-[11px] font-bold transition-all duration-200 ${String(category) === String(c.id) ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {(c.nombre || c.descripcion || "Categoria").toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 grid grid-cols-1 gap-3 lg:grid-cols-[1.45fr_1fr]">
          <DeliveryCartPanel
            loading={loading}
            cart={cart}
            subtotal={subtotal}
            currencySymbol={currencySymbol}
            isPedidoBloqueado={isPedidoBloqueado}
            cajaAbierta={cajaAbierta}
            actionBusy={actionBusy}
            saleProcessing={saleProcessing}
            isCajeroOrAdmin={isCajeroOrAdmin}
            onChangeLineNota={(lineId, val) => {
              const next = cartRef.current.map((x) => (x.lineId === lineId ? { ...x, notas: val } : x));
              cartRef.current = next;
              setCart(next);
            }}
            onUpdateQty={updateQty}
            onRemoveLine={removeCartLine}
            onCancelar={handleCancelar}
            onImprimirCuenta={handleImprimirCuenta}
            onEnviarCocina={handleEnviarCocina}
            onProcesarOrden={handleProcesarOrden}
            onGuardar={handleGuardar}
          />

          <DeliveryProductPicker
            search={search}
            setSearch={setSearch}
            isPedidoBloqueado={isPedidoBloqueado}
            cajaAbierta={cajaAbierta}
            loading={loading}
            filteredProducts={filteredProducts}
            inlineOpcionesPick={deliveryInlineOpcionesPick}
            inlineOpcionesProduct={deliveryInlineOpcionesProduct}
            onPickInlineOpcion={pickDeliveryInlineOpcion}
            onCloseInlineOpciones={() => setDeliveryInlineOpcionesProduct(null)}
            onAddProduct={addToCart}
            currencySymbol={currencySymbol}
            productGridClass={deliveryProductGridClass}
            opcionTileShell={deliveryOpcionTileShell}
          />
        </div>

        <PosProcesarVentaModal
          open={saleModalOpen}
          sessionKey={deliveryPedidoId ?? "sale"}
          onClose={() => !saleProcessing && setSaleModalOpen(false)}
          mesaLabel={`DELIVERY | ${deliveryCodigo || "Pedido"}`}
          currencySymbol={currencySymbol}
          lines={saleModalLines}
          totalOrdenBackend={saleBackendTotal}
          exchangeRate={tc}
          busy={saleProcessing}
          onGuardar={handleGuardarVenta}
        />
        <PosProductOpcionesModal
          open={deliveryOpcionesModal.open}
          product={deliveryOpcionesModal.product}
          currencySymbol={currencySymbol}
          onClose={() => setDeliveryOpcionesModal({ open: false, product: null })}
          onConfirm={(opcionesSeleccionadas) => {
            const p = deliveryOpcionesModal.product;
            setDeliveryOpcionesModal({ open: false, product: null });
            if (!p) return;
            addCartLine(p, opcionesSeleccionadas);
          }}
        />
        <DeliveryCustomerModal
          open={customerModalOpen}
          customer={customer}
          setCustomer={setCustomer}
          isPedidoBloqueado={isPedidoBloqueado}
          clientSearchQuery={clientSearchQuery}
          setClientSearchQuery={setClientSearchQuery}
          clientSuggestions={clientSuggestions}
          onSelectSuggestion={(c) => {
            setCustomer({
              id: c.id,
              nombre: c.nombre || "",
              telefono: c.telefono || "",
              direccion: c.direccion || "",
              observaciones: c.observaciones || "",
            });
            setClientSearchQuery("");
            setCustomerModalOpen(false);
            snackbar.success(`Cliente "${c.nombre}" seleccionado.`);
          }}
          onSaveCustomer={() => {
            let savedClient = null;
            if (customer && (customer.nombre || customer.telefono)) {
              const saved = saveCachedClient(customer);
              if (saved) {
                savedClient = saved;
                setCustomer(saved);
              }
            }
            setCustomerModalOpen(false);
            if (savedClient) {
              snackbar.success("Datos de cliente guardados.");
            } else if (!customer.nombre && !customer.telefono) {
              snackbar.info("Completá nombre o teléfono para guardar el cliente.");
            } else {
              snackbar.info("El cliente ya existía en caché.");
            }
          }}
          onClose={() => {
            setCustomerModalOpen(false);
            setClientSearchQuery("");
          }}
        />
        {posCancelItemPinOpen && (
          <CancelPedidoPinModal
            open
            onClose={() => !actionBusy && setPosCancelItemPinOpen(false)}
            loading={actionBusy}
            title="Cancelar producto"
            message="Ingresá el PIN de autorización para eliminar el producto de esta orden."
            onConfirm={confirmCancelItemWithPin}
          />
        )}
      </section>
    </>
  );
}
