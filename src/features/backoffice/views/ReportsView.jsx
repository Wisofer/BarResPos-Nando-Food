import { useEffect } from "react";
import { DollarSign, Download, Receipt, TrendingUp } from "lucide-react";
import { BackofficePageShell } from "../components/Skeletons.jsx";
import { ReportFilters } from "../components/reports/ReportFilters.jsx";
import { ReportTables } from "../components/reports/ReportTables.jsx";
import { OrderDetailModal } from "../components/reports/OrderDetailModal.jsx";
import { CategoriaProductosModal } from "../components/reports/CategoriaProductosModal.jsx";
import { useReports } from "../hooks/useReports.js";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import { formatCurrency } from "../utils/currency.js";
import { reportCards } from "../utils/reportUtils.js";

const TAB_LABELS = {
  ventas: "Ventas",
  "productos-top": "Más vendidos",
  meseros: "Meseros",
  categorias: "Categorías",
  caja: "Cierre de Caja",
  movimientos: "Inventario",
};

export function ReportsView({ currencySymbol = "C$" }) {
  const snackbar = useSnackbar();
  const {
    activeReport,
    setActiveReport,
    loading,
    search,
    setSearch,
    filtroVentas,
    setFiltroVentas,
    topN,
    setTopN,
    peores,
    setPeores,
    orden,
    setOrden,
    dateFilters,
    setDateFilters,
    reportData,
    ventasResumenVista,
    loadReportData,
    exportReport,
    resetFilters,
    ventasRows,
    productosTopRows,
    meserosRows,
    categoriasRows,
    movimientosRows,
    ventaDetailOpen,
    setVentaDetailOpen,
    ventaDetailLoading,
    ventaDetailData,
    onOpenVentaDetail,
    categoriaProductosOpen,
    setCategoriaProductosOpen,
    categoriaProductosLoading,
    categoriaSeleccionada,
    categoriaProductos,
    onOpenCategoriaProductos,
  } = useReports(snackbar.success, snackbar.error);

  useEffect(() => {
    if (!activeReport) {
      setActiveReport("ventas");
      return;
    }
    loadReportData();
  }, [activeReport, loadReportData, setActiveReport]);

  const currentReport = activeReport || "ventas";

  return (
    <BackofficePageShell maxWidth="7xl" className="space-y-5">
      {/* Barra superior limpia: pestañas con línea inferior + Exportar Excel */}
      <div className="flex flex-col gap-3 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Tipo de reporte"
          className="-mb-px flex items-center gap-1 overflow-x-auto"
        >
          {reportCards.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentReport === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveReport(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                <span>{TAB_LABELS[tab.id] || tab.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center pb-2 sm:pb-2.5">
          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 active:scale-[0.98] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar Excel
          </button>
        </div>
      </div>

      {currentReport === "ventas" && ventasResumenVista && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/90 bg-white px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Ventas totales</p>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <DollarSign className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-slate-900">
              {formatCurrency(ventasResumenVista.totalVentas ?? 0, currencySymbol)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Órdenes realizadas</p>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Receipt className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-slate-900">
              {ventasResumenVista.totalOrdenes ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Ticket promedio</p>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-slate-900">
              {formatCurrency(ventasResumenVista.promedioTicket ?? 0, currencySymbol)}
            </p>
          </div>
        </div>
      )}

      {/* Tarjeta unificada: Filtros como cabecera + Tabla sin bordes dobles */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <ReportFilters
          activeReport={currentReport}
          dateFilters={dateFilters}
          setDateFilters={setDateFilters}
          search={search}
          setSearch={setSearch}
          filtroVentas={filtroVentas}
          setFiltroVentas={setFiltroVentas}
          topN={topN}
          setTopN={setTopN}
          peores={peores}
          setPeores={setPeores}
          orden={orden}
          setOrden={setOrden}
          loading={loading}
          resetFilters={resetFilters}
        />

        <ReportTables
          activeReport={currentReport}
          loading={loading}
          reportData={reportData}
          ventasRows={ventasRows}
          productosTopRows={productosTopRows}
          meserosRows={meserosRows}
          categoriasRows={categoriasRows}
          movimientosRows={movimientosRows}
          onOpenVentaDetail={onOpenVentaDetail}
          onOpenCategoriaProductos={onOpenCategoriaProductos}
          currencySymbol={currencySymbol}
        />
      </section>

      <OrderDetailModal
        open={ventaDetailOpen}
        onClose={() => setVentaDetailOpen(false)}
        loading={ventaDetailLoading}
        data={ventaDetailData}
      />
      <CategoriaProductosModal
        open={categoriaProductosOpen}
        onClose={() => setCategoriaProductosOpen(false)}
        loading={categoriaProductosLoading}
        categoria={categoriaSeleccionada}
        productos={categoriaProductos}
      />
    </BackofficePageShell>
  );
}
