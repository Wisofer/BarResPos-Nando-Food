import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { backofficeApi } from "../services/backofficeApi.js";
import { usePosRealtime } from "./usePosRealtime.js";
import { PAGINATION } from "../constants/pagination.js";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { isAdminUser } from "../utils/auth.js";
import { printOrderTicket } from "../utils/orderTicketPrint.js";
import { mapListadoPedidoToRow, mapResumenToCards } from "../utils/ordersViewMappers.js";

function isEmptyDraftOrder(order) {
  const isGuardado = String(order?.status || "").toLowerCase() === "guardado";
  const total = Number(order?.total || 0);
  const productsCount = Number(order?.productsCount || 0);
  return isGuardado && total <= 0 && productsCount <= 0;
}

export function useOrdersManagement(currencySymbol) {
  const { user } = useAuth();
  const snackbar = useSnackbar();
  const isAdmin = isAdminUser(user);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [error, setError] = useState("");
  const [cards, setCards] = useState({
    totalPedidos: 0,
    pagados: 0,
    pendientes: 0,
    montoTotal: 0,
    montoTotalCobradoNeto: null,
    descuentoTotalCordobas: 0,
    pedidosPorTipo: { mesa: 0, delivery: 0 },
  });
  const [page, setPage] = useState(1);
  const [dataNonce, setDataNonce] = useState(0);
  const silentRefreshRef = useRef(false);
  /** Tras el primer load exitoso, el listado no se sustituye por skeleton en cada recarga. */
  const [listHasLoadedOnce, setListHasLoadedOnce] = useState(false);
  const [pageInfo, setPageInfo] = useState({ totalPages: 1, totalItems: 0 });
  const [detailOrder, setDetailOrder] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState({ open: false, order: null });
  const [filters, setFilters] = useState({
    estado: "",
    desde: "",
    hasta: "",
    tipo: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [showEmptyDrafts, setShowEmptyDrafts] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const silent = silentRefreshRef.current;
    silentRefreshRef.current = false;
    (async () => {
      if (!silent) setLoading(true);
      setError("");
      try {
        const filterParams = {
          estado: filters.estado || undefined,
          desde: filters.desde?.trim() || undefined,
          hasta: filters.hasta?.trim() || undefined,
          tipo: filters.tipo || undefined,
        };
        const [resumen, listado] = await Promise.all([
          backofficeApi.pedidosResumen(filterParams),
          backofficeApi.listPedidos({ ...filterParams, page, pageSize: PAGINATION.LIST_DEFAULT }),
        ]);
        if (cancelled) return;
        const items = listado?.items || [];
        const mapped = items.map((p, i) => mapListadoPedidoToRow(p, i, currencySymbol));
        const visibleRows = showEmptyDrafts ? mapped : mapped.filter((row) => !isEmptyDraftOrder(row));
        const hiddenCount = mapped.length - visibleRows.length;
        const apiTotalItems = Number(listado?.totalItems ?? mapped.length);
        setCards(mapResumenToCards(resumen));
        setOrders(visibleRows);
        setPageInfo({
          totalPages: Number(listado?.totalPages ?? 1),
          totalItems: Math.max(0, apiTotalItems - Math.max(0, hiddenCount)),
        });
      } catch (err) {
        if (!cancelled && !silent) {
          setError(err.message || "No se pudo cargar la vista de pedidos.");
        }
      } finally {
        if (!cancelled) {
          if (!silent) setLoading(false);
          setListHasLoadedOnce(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, filters.desde, filters.estado, filters.hasta, filters.tipo, currencySymbol, dataNonce, showEmptyDrafts]);

  const refreshList = useCallback((silent = false) => {
    silentRefreshRef.current = Boolean(silent);
    setDataNonce((n) => n + 1);
  }, []);

  const { connected: realtimeConnected } = usePosRealtime(["mesas", "delivery", "cocina", "caja"], () => {
    if (!showDetail) refreshList(true);
  });

  useEffect(() => {
    if (showDetail) return;
    const refreshIfVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      refreshList(true);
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
  }, [showDetail, realtimeConnected, refreshList]);


  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) => {
      const text =
        `${order.id} ${order.numero || ""} ${order.table} ${order.clienteNombre || ""} ${order.waiter} ${order.mesaId || ""} ${order.meseroId || ""}`.toLowerCase();
      return text.includes(q);
    });
  }, [orders, searchTerm]);

  const applyQuickStatus = (estado) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, estado }));
  };

  const applyTipoFilter = (tipo) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, tipo }));
  };

  const clearFilters = () => {
    setPage(1);
    setFilters({ estado: "", desde: "", hasta: "", tipo: "" });
  };

  const applyServerFilters = () => {
    setPage(1);
    setDataNonce((n) => n + 1);
  };

  const handleExport = async () => {
    setExporting(true);
    setError("");
    try {
      const blob = await backofficeApi.exportPedidosExcel({
        ...(filters.estado ? { estado: filters.estado } : {}),
        ...(filters.desde ? { desde: filters.desde.trim() } : {}),
        ...(filters.hasta ? { hasta: filters.hasta.trim() } : {}),
        ...(filters.tipo ? { tipo: filters.tipo } : {}),
      });
      const fileUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = fileUrl;
      anchor.download = `pedidos-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(fileUrl);
      snackbar.success("Excel de pedidos descargado correctamente.");
    } catch (err) {
      setError(err.message || "Error exportando pedidos.");
    } finally {
      setExporting(false);
    }
  };

  const openDetail = async (order) => {
    setBusyAction(true);
    setError("");
    try {
      const detail = await backofficeApi.getPedido(order.rowId);
      setDetailOrder(detail);
      setShowDetail(true);
    } catch (err) {
      setError(err.message || "No se pudo cargar el detalle del pedido.");
    } finally {
      setBusyAction(false);
    }
  };


  const printDetail = () => {
    if (!detailOrder) return;
    void printOrderTicket({ order: detailOrder, currencySymbol, snackbar });
  };

  const cancelOrder = (order) => {
    setConfirmCancel({ open: true, order });
  };

  const backFromDetail = () => {
    setShowDetail(false);
  };

  const onCancelPedidoConfirm = async (codigo) => {
    const order = confirmCancel.order;
    if (!order) throw new Error("Pedido no seleccionado.");
    setBusyAction(true);
    try {
      await backofficeApi.pedidoCancelar(order.rowId, codigo);
      snackbar.success("Pedido cancelado.");
      setConfirmCancel({ open: false, order: null });
      refreshList();
      if (showDetail && detailOrder && (detailOrder.id == order.rowId || Number(detailOrder.id) === Number(order.rowId))) {
        try {
          const r = await backofficeApi.getPedido(order.rowId);
          setDetailOrder(r);
        } catch {
          setShowDetail(false);
        }
      }
    } finally {
      setBusyAction(false);
    }
  };

  return {
    isAdmin,
    loading,
    listHasLoadedOnce,
    error,
    cards,
    filteredOrders,
    page,
    setPage,
    pageInfo,
    filters,
    setFilters,
    searchTerm,
    setSearchTerm,
    showEmptyDrafts,
    setShowEmptyDrafts,
    exporting,
    busyAction,
    detailOrder,
    showDetail,
    confirmCancel,
    setConfirmCancel,
    onCancelPedidoConfirm,
    refreshList,
    applyQuickStatus,
    applyTipoFilter,
    clearFilters,
    handleExport,
    openDetail,
    cancelOrder,
    printDetail,
    backFromDetail,
    applyServerFilters,
  };
}
