import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useSnackbar } from "../contexts/SnackbarContext.jsx";
import { TicketPreviewModal } from "../components/ui/TicketPreviewModal.jsx";
import { ConfirmModal } from "../components/ui/ConfirmModal.jsx";
import { BackofficeShellHeaderActions } from "../features/backoffice/components/BackofficeShellHeaderActions.jsx";
import { MobileNav } from "../features/backoffice/components/MobileNav.jsx";
import { SidebarNav } from "../features/backoffice/components/SidebarNav.jsx";
import {
  CashierSkeleton,
  DashboardSkeleton,
  KitchenSkeleton,
  MesasGridSkeleton,
  ProductsGridSkeleton,
  SettingsSkeleton,
  TablePageSkeleton,
} from "../features/backoffice/components/Skeletons.jsx";
import { NAV_ITEMS } from "../features/backoffice/constants.js";
import { backofficeApi } from "../features/backoffice/services/backofficeApi.js";
import { PAGINATION } from "../features/backoffice/constants/pagination.js";
import { DEFAULT_TIPO_CAMBIO_USD, parseTipoCambioApiResponse, resolveCurrencySymbol } from "../features/backoffice/utils/currency.js";
import { POS_EXCHANGE_RATE_UPDATED_EVENT } from "../features/backoffice/constants/posEvents.js";
import { pickPortalTagline } from "../features/backoffice/utils/portalConfig.js";
import { canAccessView, getAllowedViewIds } from "../features/backoffice/utils/auth.js";
import { displayUserName } from "../utils/authUser.js";
import { usePosRealtime } from "../features/backoffice/hooks/usePosRealtime.js";

function renderModuleSkeleton(viewId) {
  switch (viewId) {
    case "dashboard":
      return <DashboardSkeleton />;
    case "tables":
      return <MesasGridSkeleton />;
    case "products":
      return <ProductsGridSkeleton />;
    case "orders":
      return <TablePageSkeleton showKpis kpiCount={4} rows={6} maxWidth="7xl" />;
    case "reports":
      return <TablePageSkeleton showKpis kpiCount={3} rows={5} maxWidth="7xl" />;
    case "kitchen":
      return <KitchenSkeleton />;
    case "cashier":
      return <CashierSkeleton />;
    case "settings":
      return <SettingsSkeleton />;
    case "audit":
      return <TablePageSkeleton rows={6} maxWidth="7xl" />;
    default:
      return <TablePageSkeleton rows={6} />;
  }
}

const CashierView = lazy(() => import("../features/backoffice/views/CashierView.jsx").then((module) => ({ default: module.CashierView })));
const ClientsView = lazy(() => import("../features/backoffice/views/ClientsView.jsx").then((module) => ({ default: module.ClientsView })));
const DashboardView = lazy(() => import("../features/backoffice/views/DashboardView.jsx").then((module) => ({ default: module.DashboardView })));
const DeliveryView = lazy(() => import("../features/backoffice/views/DeliveryView.jsx").then((module) => ({ default: module.DeliveryView })));
const KitchenView = lazy(() => import("../features/backoffice/views/KitchenView.jsx").then((module) => ({ default: module.KitchenView })));
const OrdersView = lazy(() => import("../features/backoffice/views/OrdersView.jsx").then((module) => ({ default: module.OrdersView })));
const ProductsView = lazy(() => import("../features/backoffice/views/ProductsView.jsx").then((module) => ({ default: module.ProductsView })));
const CostosView = lazy(() => import("../features/backoffice/views/CostosView.jsx"));
const ProvidersView = lazy(() => import("../features/backoffice/providers/ProvidersView.jsx").then((module) => ({ default: module.ProvidersView })));
const ReportsView = lazy(() => import("../features/backoffice/views/ReportsView.jsx").then((module) => ({ default: module.ReportsView })));
const SettingsView = lazy(() => import("../features/backoffice/views/SettingsView.jsx").then((module) => ({ default: module.SettingsView })));
const TablesView = lazy(() => import("../features/backoffice/views/TablesView.jsx").then((module) => ({ default: module.TablesView })));
const UsersView = lazy(() => import("../features/backoffice/views/UsersView.jsx").then((module) => ({ default: module.UsersView })));
const LocationsView = lazy(() => import("../features/backoffice/views/LocationsView.jsx").then((module) => ({ default: module.LocationsView })));
const AuditView = lazy(() => import("../features/backoffice/views/AuditView.jsx").then((module) => ({ default: module.AuditView })));

const SIDEBAR_COLLAPSED_KEY = "barrest-sidebar-collapsed";
const TITLES = {
  dashboard: "Dashboard",
  orders: "Gestión de pedidos",
  tables: "Gestión de mesas",
  delivery: "Delivery",
  clients: "Clientes",
  products: "Gestión de productos",
  costs: "Costos, Escandallos & Recetas",
  providers: "Proveedores",
  kitchen: "Cocina",
  cashier: "Caja",
  users: "Usuarios",
  settings: "Configuraciones",
  reports: "Reportes",
  locations: "Ubicaciones de mesas",
  audit: "Auditoría de Actividad",
};

/** Lista que envía el resumen del dashboard (varias formas posibles del API). */
function extractDashboardLowStockList(dashboard) {
  if (!dashboard || typeof dashboard !== "object") return [];
  const candidates = [
    dashboard.productosStockBajoLista,
    dashboard.ProductosStockBajoLista,
    dashboard.productos_stock_bajo_lista,
    dashboard.productosStockBajo,
    dashboard.ProductosStockBajo,
    dashboard.kpis?.productosStockBajoLista,
    dashboard.kpis?.ProductosStockBajoLista,
    dashboard.Kpis?.productosStockBajoLista,
    dashboard.Kpis?.ProductosStockBajoLista,
  ];
  for (const v of candidates) {
    if (Array.isArray(v) && v.length > 0) return v;
  }
  return [];
}

/** Misma regla que en Productos: controlarStock + mínimo > 0 + stock <= mínimo. */
function lowStockFromProductosCatalog(items) {
  const list = Array.isArray(items) ? items : [];
  const out = [];
  for (const p of list) {
    const ctrl = Boolean(p.controlarStock ?? p.ControlarStock);
    const min = Number(p.stockMinimo ?? p.stock_minimo ?? p.StockMinimo ?? 0);
    const stock = Number(p.stock ?? p.Stock ?? 0);
    if (!ctrl || min <= 0 || stock > min) continue;
    out.push({
      id: p.id ?? p.Id,
      nombre: p.nombre ?? p.Nombre ?? "Producto",
      stock,
      stockMinimo: min,
    });
  }
  return out;
}

/** Alineado con breakpoint `lg` de Tailwind (1024px): móvil/tablet < 1024, escritorio >= 1024. */
const MOBILE_MQ = "(max-width: 1023px)";

export function AuthHome() {
  const { user, logout, sessionLoading } = useAuth();
  const snackbar = useSnackbar();
  const lowStockSigRef = useRef(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true"
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const requestLogout = useCallback(() => setLogoutConfirmOpen(true), []);
  const [isNarrowViewport, setIsNarrowViewport] = useState(
    () => (typeof window !== "undefined" ? window.matchMedia(MOBILE_MQ).matches : true)
  );
  const [activeView, setActiveView] = useState("dashboard");
  const [currencySymbol, setCurrencySymbol] = useState("C$");
  const [tipoCambio, setTipoCambio] = useState(DEFAULT_TIPO_CAMBIO_USD);
  const [portalTagline, setPortalTagline] = useState("");
  const [lowStockItems, setLowStockItems] = useState([]);
  const [enablePantallaCocina, setEnablePantallaCocina] = useState(true);
  const allowedViewIds = useMemo(() => {
    const rawIds = getAllowedViewIds(user);
    if (!enablePantallaCocina) {
      return rawIds.filter(id => id !== "kitchen");
    }
    return rawIds;
  }, [user, enablePantallaCocina]);
  const navItems = useMemo(() => NAV_ITEMS.filter((item) => allowedViewIds.includes(item.id)), [allowedViewIds]);

  /** No montar MobileNav en escritorio: evita cualquier fuga de `fixed` / caché con la barra móvil. */
  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => {
      const narrow = mq.matches;
      setIsNarrowViewport(narrow);
      if (!narrow) setMobileMenuOpen(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([backofficeApi.configuraciones(), backofficeApi.configuracionTipoCambio().catch(() => null)])
      .then(([data, tc]) => {
        if (!mounted) return;
        const list = Array.isArray(data) ? data : data?.items || [];
        
        // Sincronizar logo de tickets en cache local
        const hasLogo = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "").toLowerCase() === "tickets:logourl");
        const url = hasLogo ? hasLogo.valor || hasLogo.Valor || "" : "";
        if (url) {
          localStorage.setItem("pos_logo_url", url);
        } else {
          localStorage.removeItem("pos_logo_url");
        }
        window.dispatchEvent(new Event("pos_logo_updated"));

        setCurrencySymbol(resolveCurrencySymbol(list));
        setPortalTagline(pickPortalTagline(list));
        const parsed = parseTipoCambioApiResponse(tc);
        setTipoCambio(parsed != null ? parsed : DEFAULT_TIPO_CAMBIO_USD);
        
        const hasCocina = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "") === "Restaurante:HabilitarPantallaCocina");
        setEnablePantallaCocina(hasCocina ? hasCocina.valor !== "false" && hasCocina.Valor !== "false" : true);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onTcUpdated = () => {
      void Promise.all([backofficeApi.configuraciones(), backofficeApi.configuracionTipoCambio().catch(() => null)]).then(
        ([data, tc]) => {
          const list = Array.isArray(data) ? data : data?.items || [];
          
          // Sincronizar logo de tickets en cache local
          const hasLogo = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "").toLowerCase() === "tickets:logourl");
          const url = hasLogo ? hasLogo.valor || hasLogo.Valor || "" : "";
          if (url) {
            localStorage.setItem("pos_logo_url", url);
          } else {
            localStorage.removeItem("pos_logo_url");
          }
          window.dispatchEvent(new Event("pos_logo_updated"));

          setCurrencySymbol(resolveCurrencySymbol(list));
          setPortalTagline(pickPortalTagline(list));
          const parsed = parseTipoCambioApiResponse(tc);
          setTipoCambio(parsed != null ? parsed : DEFAULT_TIPO_CAMBIO_USD);
        },
      ).catch(() => {});
    };
    window.addEventListener(POS_EXCHANGE_RATE_UPDATED_EVENT, onTcUpdated);
    return () => window.removeEventListener(POS_EXCHANGE_RATE_UPDATED_EVENT, onTcUpdated);
  }, []);

  useEffect(() => {
    const onConfigUpdated = () => {
      void backofficeApi.configuraciones().then((data) => {
        const list = Array.isArray(data) ? data : data?.items || [];
        const hasCocina = list.find(cfg => String(cfg?.clave ?? cfg?.Clave ?? "") === "Restaurante:HabilitarPantallaCocina");
        setEnablePantallaCocina(hasCocina ? hasCocina.valor !== "false" && hasCocina.Valor !== "false" : true);
      }).catch(() => {});
    };
    window.addEventListener("pos_config_updated", onConfigUpdated);
    return () => window.removeEventListener("pos_config_updated", onConfigUpdated);
  }, []);

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
  };

  const openView = (view) => {
    if (!canAccessView(user, view)) return;
    setActiveView(view);
    setMobileMenuOpen(false);
  };


  if (!allowedViewIds.includes(activeView)) {
    setActiveView(allowedViewIds[0] || "dashboard");
  }

  /** Caché/HMR: quitar <nav> huérfano en body (portales viejos) antes de pintar. */
  useLayoutEffect(() => {
    for (const el of Array.from(document.body.children)) {
      if (el instanceof HTMLElement && el.tagName === "NAV") {
        el.remove();
      }
    }
  }, []);

  const refreshLowStock = useCallback(async () => {
    try {
      const [dashboard, productosRes] = await Promise.all([
        backofficeApi.dashboardResumen({ topProductos: 3 }),
        backofficeApi.listProductos({ page: 1, pageSize: PAGINATION.CATALOG_ALERTS, activos: true }),
      ]);
      let list = extractDashboardLowStockList(dashboard);
      if (list.length === 0) {
        const rawItems = productosRes?.items ?? productosRes?.Items ?? [];
        list = lowStockFromProductosCatalog(rawItems).map((p) => ({
          id: p.id,
          nombre: p.nombre,
          stock: p.stock,
          stockMinimo: p.stockMinimo,
        }));
      } else {
        list = list.map((p) => ({
          id: p.id ?? p.Id,
          nombre: p.nombre ?? p.Nombre ?? "Producto",
          stock: p.stock ?? p.Stock ?? 0,
          stockMinimo: p.stockMinimo ?? p.StockMinimo ?? 0,
        }));
      }
      setLowStockItems(list);
      if (list.length === 0) {
        lowStockSigRef.current = null;
        return;
      }
      const sig = list
        .map((p) => `${p.id}:${p.nombre}:${p.stock}:${p.stockMinimo}`)
        .sort()
        .join("|");
      if (lowStockSigRef.current === sig) return;
      lowStockSigRef.current = sig;
      const count = list.length;
      const preview = list
        .slice(0, 3)
        .map((p) => `${p.nombre} (${p.stock}/${p.stockMinimo})`)
        .join(" · ");
      const suffix = count > 3 ? ` · +${count - 3} más` : "";
      snackbar.info(`Stock bajo: ${count} producto(s) — ${preview}${suffix}`);
    } catch {
      lowStockSigRef.current = null;
      setLowStockItems([]);
    }
  }, [snackbar]);

  usePosRealtime("catalogo", () => {
    window.dispatchEvent(new Event("barrest-inventory-updated"));
  });

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    void refreshLowStock();
    /* eslint-enable react-hooks/set-state-in-effect */
    const onRefresh = () => void refreshLowStock();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("barrest-inventory-updated", onRefresh);
    const interval = setInterval(onRefresh, 90_000);
    return () => {
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("barrest-inventory-updated", onRefresh);
      clearInterval(interval);
    };
  }, [refreshLowStock]);

  const ActiveView = useMemo(() => {
    if (activeView === "products") return ProductsView;
    if (activeView === "costs") return CostosView;
    if (activeView === "providers") return ProvidersView;
    if (activeView === "kitchen") return KitchenView;
    if (activeView === "cashier") return CashierView;
    if (activeView === "users") return UsersView;
    if (activeView === "settings") return SettingsView;
    if (activeView === "orders") return OrdersView;
    if (activeView === "tables") return TablesView;
    if (activeView === "locations") return LocationsView;
    if (activeView === "delivery") return DeliveryView;
    if (activeView === "clients") return ClientsView;
    if (activeView === "reports") return ReportsView;
    if (activeView === "audit") return AuditView;
    return DashboardView;
  }, [activeView]);

  const showViewHeader = true;

  return (
    <main className="min-h-screen min-w-0 bg-slate-50 p-3 md:p-4 lg:p-0">
      {isNarrowViewport ? (
        <MobileNav
          open={mobileMenuOpen}
          setOpen={setMobileMenuOpen}
          activeView={activeView}
          onChangeView={openView}
          onLogout={requestLogout}
          sessionLoading={sessionLoading}
          navItems={navItems}
          topBarEnd={
            <BackofficeShellHeaderActions
              variant="topbar"
              user={user}
              logout={requestLogout}
              sessionLoading={sessionLoading}
              lowStockItems={lowStockItems}
              refreshLowStock={refreshLowStock}
              openView={openView}
              allowedViewIds={allowedViewIds}
            />
          }
        />
      ) : null}

      <div
        className={`grid min-h-0 w-full min-w-0 grid-cols-1 lg:h-screen lg:max-h-screen lg:overflow-hidden ${
          sidebarCollapsed
            ? "lg:grid-cols-[64px_minmax(0,1fr)]"
            : "lg:grid-cols-[240px_minmax(0,1fr)]"
        }`}
      >
        <SidebarNav
          collapsed={sidebarCollapsed}
          activeView={activeView}
          onChangeView={openView}
          onLogout={requestLogout}
          sessionLoading={sessionLoading}
          navItems={navItems}
        />

        <section className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
          {showViewHeader && (
            <header className="relative z-40 hidden h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200/90 bg-white px-4 sm:px-6 lg:flex">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  aria-label={sidebarCollapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
                  title={sidebarCollapsed ? "Expandir menú" : "Contraer menú"}
                >
                  {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                </button>
                <div className="h-4 w-px bg-slate-200" />
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <h1 className="truncate text-base font-semibold tracking-tight text-slate-900">
                    {TITLES[activeView] || `Hola ${displayUserName(user) || "equipo"} 👋`}
                  </h1>
                  {portalTagline ? (
                    <span className="hidden truncate text-xs text-slate-400 xl:inline">
                      {portalTagline}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="shrink-0">
                <BackofficeShellHeaderActions
                  variant="card"
                  user={user}
                  logout={requestLogout}
                  sessionLoading={sessionLoading}
                  lowStockItems={lowStockItems}
                  refreshLowStock={refreshLowStock}
                  openView={openView}
                  allowedViewIds={allowedViewIds}
                />
              </div>
            </header>
          )}
          <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto lg:p-5">
            <Suspense fallback={renderModuleSkeleton(activeView)}>
              <ActiveView 
                currencySymbol={currencySymbol} 
                exchangeRate={tipoCambio} 
                activeView={activeView}
                openView={openView}
              />
            </Suspense>
          </div>
        </section>
      </div>
      <TicketPreviewModal />
      <ConfirmModal
        open={logoutConfirmOpen}
        onClose={() => !sessionLoading && setLogoutConfirmOpen(false)}
        title="Cerrar sesión"
        message="¿Estás seguro de que deseas cerrar sesión?"
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        loading={sessionLoading}
        onConfirm={logout}
      />
    </main>
  );
}
