import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Download,
  History,
  LayoutGrid,
  List,
  Package,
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
  const [stockMenuOpen, setStockMenuOpen] = useState(false);
  const stockMenuRef = useRef(null);

  useEffect(() => {
    if (!stockMenuOpen) return;
    const onDown = (e) => {
      if (stockMenuRef.current && !stockMenuRef.current.contains(e.target)) {
        setStockMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setStockMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [stockMenuOpen]);

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      {/* Fila 1: Buscador + Menú Stock + Categorías + Excel + Nuevo producto */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-xs lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onCategoryChange(selectedCategory);
            }}
            placeholder="Buscar por nombre o código…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm font-medium text-slate-800 placeholder:text-slate-400 transition focus:bg-white focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 md:shrink-0">
          <div className="relative" ref={stockMenuRef}>
            <button
              type="button"
              onClick={() => setStockMenuOpen((o) => !o)}
              aria-expanded={stockMenuOpen}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
            >
              <Package className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              Stock
              <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${stockMenuOpen ? "rotate-180" : ""}`} />
            </button>

            {stockMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setStockMenuOpen(false);
                    void openStockModal("entrada");
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 cursor-pointer"
                >
                  <PackagePlus className="h-3.5 w-3.5 shrink-0" />
                  Entrada de stock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStockMenuOpen(false);
                    void openStockModal("salida");
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-700 transition hover:bg-rose-50 cursor-pointer"
                >
                  <PackageMinus className="h-3.5 w-3.5 shrink-0" />
                  Salida de stock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStockMenuOpen(false);
                    void openStockModal("ajuste");
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  Ajuste de stock
                </button>
                <div className="my-1 h-px bg-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setStockMenuOpen(false);
                    openGlobalMovements();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 cursor-pointer"
                >
                  <History className="h-3.5 w-3.5 shrink-0" />
                  Ver movimientos
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCategories}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <Tags className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            Categorías
          </button>

          <button
            type="button"
            onClick={exportProductsExcel}
            disabled={saving}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            Excel
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo producto
          </button>
        </div>
      </div>

      {/* Fila 2: Píldoras de categoría de 1 clic + Toggle Grid/Lista */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => onCategoryChange("")}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              !selectedCategory
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Todas
          </button>
          {categories.map((c) => {
            const val = String(c.id);
            const active = String(selectedCategory) === val;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onCategoryChange(val)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {c.nombre || c.descripcion || `Categoría ${c.id}`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50/70 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => toggleViewMode("grid")}
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition cursor-pointer ${
              viewMode === "grid"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-400 hover:text-slate-600"
            }`}
            title="Vista Cuadrícula"
          >
            <LayoutGrid className="h-4 w-4" />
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
