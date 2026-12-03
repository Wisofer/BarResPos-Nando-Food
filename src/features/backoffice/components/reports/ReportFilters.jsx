import { Search, X } from "lucide-react";

const filtrosVentas = [
  { value: "todas", label: "Todas" },
  { value: "mesa", label: "Mesa" },
  { value: "delivery", label: "Delivery" },
  { value: "anuladas", label: "Anuladas" },
];

const SEARCH_PLACEHOLDERS = {
  ventas: "Buscar documento o método...",
  "productos-top": "Buscar producto...",
  meseros: "Buscar mesero...",
  categorias: "Buscar categoría...",
  caja: "Buscar cierre...",
  movimientos: "Buscar producto o movimiento...",
};

export function ReportFilters({
  activeReport,
  dateFilters,
  setDateFilters,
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
}) {
  const placeholder = SEARCH_PLACEHOLDERS[activeReport] || "Buscar...";

  return (
    <div className="border-b border-slate-100 px-4 py-3.5 sm:px-5">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        {/* Rango de fechas y buscador */}
        <div className="flex flex-1 flex-col items-center gap-2.5 sm:flex-row">
          <div className="flex w-full items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 sm:w-auto">
            <input
              type="date"
              value={dateFilters.desde}
              onChange={(e) => setDateFilters((p) => ({ ...p, desde: e.target.value }))}
              className="w-full bg-transparent text-xs font-medium text-slate-700 outline-none sm:w-auto"
            />
            <span className="px-1.5 text-xs font-medium text-slate-400">—</span>
            <input
              type="date"
              value={dateFilters.hasta}
              onChange={(e) => setDateFilters((p) => ({ ...p, hasta: e.target.value }))}
              className="w-full bg-transparent text-xs font-medium text-slate-700 outline-none sm:w-auto"
            />
          </div>

          <div className="relative w-full flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={placeholder}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filtros específicos del reporte */}
        <div className="flex w-full flex-wrap items-center gap-2.5 md:w-auto">
          {activeReport === "ventas" && (
            <div className="flex w-full items-center rounded-lg bg-slate-100/90 p-0.5 md:w-auto">
              {filtrosVentas.map((op) => (
                <button
                  key={op.value}
                  type="button"
                  onClick={() => setFiltroVentas(op.value)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer md:flex-none ${
                    filtroVentas === op.value
                      ? "bg-white text-slate-900 shadow-xs font-semibold"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          )}

          {activeReport === "productos-top" && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center rounded-lg bg-slate-100/90 p-0.5">
                <button
                  type="button"
                  onClick={() => { setOrden?.("mas_vendidos"); setPeores?.(false); }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    (orden === "mas_vendidos" || (!orden && !peores)) ? "bg-white text-slate-900 shadow-xs font-semibold" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Más vendidos
                </button>
                <button
                  type="button"
                  onClick={() => { setOrden?.("menos_vendidos"); setPeores?.(true); }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    (orden === "menos_vendidos" || peores) ? "bg-white text-slate-900 shadow-xs font-semibold" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Menos vendidos
                </button>
                <button
                  type="button"
                  onClick={() => { setOrden?.("mayor_ingreso"); setPeores?.(false); }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    orden === "mayor_ingreso" ? "bg-white text-slate-900 shadow-xs font-semibold" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Mayor ingreso
                </button>
              </div>

              <div className="flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                <span className="mr-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Mostrar</span>
                <select
                  value={topN}
                  onChange={(e) => setTopN?.(Number(e.target.value))}
                  className="bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  <option value={10}>Top 10</option>
                  <option value={25}>Top 25</option>
                  <option value={50}>Top 50</option>
                  <option value={0}>Ver todos</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
