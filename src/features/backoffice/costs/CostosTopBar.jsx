import {
  Calculator,
  ChevronRight,
  Cloud,
  Eraser,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Percent,
  RotateCcw,
  Save,
  TrendingUp,
} from "lucide-react";

export function CostosTopBar({
  screen,
  activeCategoryObj,
  fromCategoryObj,
  activeRecipeObj,
  hasCustomCostosPin,
  syncStatus,
  goHome,
  openCategory,
  openTool,
  requestClearAll,
  handleResetToFactoryExcel,
  onOpenPinModal,
  onLock,
  handleSaveManual,
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={goHome}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
            screen.type === "home"
              ? "bg-indigo-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Layers size={14} />
          Categorías y Recetas
        </button>

        {screen.type === "submenu" && activeCategoryObj && (
          <>
            <ChevronRight size={14} className="text-slate-400" />
            <span className="rounded-xl bg-indigo-50 border border-indigo-200/80 px-3 py-1.5 text-xs font-extrabold text-indigo-800">
              {activeCategoryObj.name}
            </span>
          </>
        )}

        {screen.type === "recipe" && activeRecipeObj && (
          <>
            {fromCategoryObj && (
              <>
                <ChevronRight size={14} className="text-slate-400" />
                <button
                  type="button"
                  onClick={() => openCategory(fromCategoryObj.id)}
                  className="rounded-xl bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  {fromCategoryObj.name}
                </button>
              </>
            )}
            <ChevronRight size={14} className="text-slate-400" />
            <span className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
              {activeRecipeObj.displayName || activeRecipeObj.sheetName}
            </span>
          </>
        )}

        {screen.type === "porcentajes" && (
          <>
            <ChevronRight size={14} className="text-slate-400" />
            <span className="rounded-xl bg-indigo-50 border border-indigo-200/80 px-3 py-1.5 text-xs font-extrabold text-indigo-800">
              Porcentajes (G/V)
            </span>
          </>
        )}

        {screen.type === "precios" && (
          <>
            <ChevronRight size={14} className="text-slate-400" />
            <span className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
              Precios Oficiales
            </span>
          </>
        )}

        {screen.type === "calculadora" && (
          <>
            <ChevronRight size={14} className="text-slate-400" />
            <span className="rounded-xl bg-blue-50 border border-blue-200/80 px-3 py-1.5 text-xs font-extrabold text-blue-800">
              Calculadora
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => openTool("porcentajes")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
            screen.type === "porcentajes"
              ? "bg-indigo-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Percent size={13} />
          Porcentajes
        </button>

        <button
          type="button"
          onClick={() => openTool("precios")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
            screen.type === "precios"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <TrendingUp size={13} />
          Precios
        </button>

        <button
          type="button"
          onClick={() => openTool("calculadora")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
            screen.type === "calculadora"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Calculator size={13} />
          Calculadora
        </button>

        <div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block" />

        <button
          type="button"
          onClick={requestClearAll}
          title="Vaciar todo para empezar desde cero"
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors cursor-pointer"
        >
          <Eraser size={13} />
          Limpiar todo
        </button>

        <button
          type="button"
          onClick={handleResetToFactoryExcel}
          title="Restaurar catálogo de ejemplo"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
        >
          <RotateCcw size={13} />
          Restaurar
        </button>

        <button
          type="button"
          onClick={onOpenPinModal}
          title={hasCustomCostosPin ? "Cambiar PIN exclusivo de Costos" : "Configurar PIN exclusivo para Costos"}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
        >
          <KeyRound size={13} />
          PIN
        </button>

        <button
          type="button"
          onClick={onLock}
          title="Bloquear módulo de Costos"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-100 p-1.5 text-slate-600 transition-colors cursor-pointer"
        >
          <Lock size={14} />
        </button>

        <button
          type="button"
          onClick={() => void handleSaveManual()}
          title="Clic para guardar manualmente en SQLite (también autoguarda en cada cambio)"
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-xs transition-colors cursor-pointer border ${
            syncStatus === "saving" || syncStatus === "loading"
              ? "bg-indigo-600 text-white border-indigo-600"
              : syncStatus === "error"
                ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-500"
                : "bg-slate-900 hover:bg-slate-800 text-white border-slate-900"
          }`}
        >
          {syncStatus === "saving" || syncStatus === "loading" ? (
            <Loader2 size={13} className="animate-spin" />
          ) : syncStatus === "saved" ? (
            <Cloud size={13} className="text-emerald-400" />
          ) : (
            <Save size={13} />
          )}
          {syncStatus === "loading"
            ? "Cargando…"
            : syncStatus === "saving"
              ? "Guardando…"
              : syncStatus === "error"
                ? "Reintentar guardar"
                : "Guardado (SQLite)"}
        </button>
      </div>
    </div>
  );
}
