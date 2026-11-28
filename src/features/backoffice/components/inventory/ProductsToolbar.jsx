import {
  Download,
  History,
  LayoutGrid,
  List,
  PackageMinus,
  PackagePlus,
  Plus,
  Search,
  SlidersHorizontal,
  Tags,
} from "lucide-react";

export function ProductsToolbar({
  search,
  setSearch,
  selectedCategory,
  categories,
  onCategoryChange,
  openCreate,
  openStockModal,
  openGlobalMovements,
  exportProductsExcel,
  saving,
  onOpenCategories,
  viewMode,
  toggleViewMode,
}) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto] md:items-center">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onCategoryChange(selectedCategory);
              }}
              placeholder="Buscar por nombre o código…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-sm font-medium focus:bg-white focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all focus:outline-none placeholder:text-slate-400 text-slate-800"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-auto cursor-pointer"
          >
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre || c.descripcion || `Categoria ${c.id}`}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onCategoryChange(selectedCategory)}
            className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 active:scale-95 transition-all cursor-pointer"
          >
            Filtrar
          </button>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-700 shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nuevo producto
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 pt-4">
        <div className="overflow-x-auto pb-1 sm:pb-0">
          <div className="flex w-max gap-2">
            <button
              type="button"
              onClick={() => void openStockModal("entrada")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 border border-emerald-100/50 px-3.5 py-2 text-xs font-bold transition active:scale-95 cursor-pointer"
            >
              <PackagePlus className="h-3.5 w-3.5 shrink-0" />
              Entrada Stock
            </button>
            <button
              type="button"
              onClick={() => void openStockModal("salida")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100/80 border border-rose-150/50 px-3.5 py-2 text-xs font-bold transition active:scale-95 cursor-pointer"
            >
              <PackageMinus className="h-3.5 w-3.5 shrink-0" />
              Salida Stock
            </button>
            <button
              type="button"
              onClick={() => void openStockModal("ajuste")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100/80 border border-blue-150/50 px-3.5 py-2 text-xs font-bold transition active:scale-95 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              Ajuste Stock
            </button>
            <button
              type="button"
              onClick={openGlobalMovements}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 text-indigo-750 hover:bg-indigo-100/80 border border-indigo-150/50 px-3.5 py-2 text-xs font-bold transition active:scale-95 cursor-pointer"
            >
              <History className="h-3.5 w-3.5 shrink-0" />
              Ver Movimientos
            </button>
            <button
              type="button"
              onClick={exportProductsExcel}
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 text-slate-700 hover:bg-slate-100/80 border border-slate-200/80 px-3.5 py-2 text-xs font-bold transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              Exportar Excel
            </button>
            <button
              type="button"
              onClick={onOpenCategories}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100/80 border border-purple-150/50 px-3.5 py-2 text-xs font-bold transition active:scale-95 cursor-pointer"
            >
              <Tags className="h-3.5 w-3.5 shrink-0" />
              Categorías
            </button>
          </div>
        </div>

        <div className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50/50 p-1 shrink-0 self-end sm:self-auto shadow-sm">
          <button
            type="button"
            onClick={() => toggleViewMode("grid")}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all active:scale-95 cursor-pointer ${
              viewMode === "grid"
                ? "bg-white text-indigo-650 shadow-sm border border-slate-200/50"
                : "text-slate-400 hover:text-slate-600"
            }`}
            title="Vista Cuadrícula"
          >
            <LayoutGrid className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleViewMode("list")}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-all active:scale-95 cursor-pointer ${
              viewMode === "list"
                ? "bg-white text-indigo-650 shadow-sm border border-slate-200/50"
                : "text-slate-400 hover:text-slate-600"
            }`}
            title="Vista Lista"
          >
            <List className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
