import { LayoutGrid, Map, Maximize2, Layers, Plus, Lock, Unlock, RotateCcw } from "lucide-react";

export function TablesMesasStatsBar({
  total,
  libres,
  ocupadas,
  reservadas,
  cajaAbierta,
  onUbicaciones,
  onNuevaMesa,
  layoutMode = "zonas",
  onLayoutModeChange,
  onToggleMaximize,
  enableVistaZonas = true,
  enableVistaPlano = true,
  isAdmin = false,
  isEditingPlano = false,
  onToggleEditingPlano,
  onReorganizarPlano,
}) {
  return (
    <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2.5">
      {/* KPI stats */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 whitespace-nowrap text-xs font-semibold text-slate-500">
          {total} {total === 1 ? "mesa" : "mesas"}
        </span>
        {cajaAbierta === false ? (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-rose-600">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            <span>Caja cerrada</span>
          </span>
        ) : (
          <>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200/70 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Libres: {libres}</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-200/70 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              <span>Ocupadas: {ocupadas}</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-violet-200/70 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
              <span>Reservadas: {reservadas}</span>
            </span>
          </>
        )}
      </div>

      {/* Control Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 lg:shrink-0 lg:flex-nowrap">
        {typeof onLayoutModeChange === "function" && enableVistaZonas && enableVistaPlano && (
          <div className="inline-flex rounded-lg border border-slate-200/80 bg-slate-100 p-0.5 shadow-inner">
            <button
              type="button"
              onClick={() => onLayoutModeChange("zonas")}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[11px] font-bold transition-all duration-200 ${
                layoutMode === "zonas" 
                  ? "bg-white text-slate-800 shadow-sm" 
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Vista por zonas"
            >
              <LayoutGrid className="h-3.5 sm:h-4 sm:w-4 w-3.5" />
              Zonas
            </button>
            <button
              type="button"
              onClick={() => onLayoutModeChange("plano")}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[11px] font-bold transition-all duration-200 ${
                layoutMode === "plano" 
                  ? "bg-white text-slate-800 shadow-sm" 
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Vista plano (arrastrar mesas)"
            >
              <Map className="h-3.5 sm:h-4 sm:w-4 w-3.5" />
              Plano
            </button>
          </div>
        )}

        {/* Controles del Plano: Candado y Reorganizar — solo visibles en modo plano */}
        {layoutMode === "plano" && isAdmin && (
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-100 p-0.5 shadow-inner">
            <button
              type="button"
              onClick={onToggleEditingPlano}
              className={`p-1.5 rounded-md border transition-all cursor-pointer ${
                isEditingPlano
                  ? "border-amber-300 bg-amber-50 text-amber-700 ring-1 ring-amber-400/40 shadow-sm"
                  : "border-transparent bg-transparent text-slate-600 hover:bg-white hover:text-slate-900 hover:border-slate-200"
              }`}
              title={isEditingPlano ? "🔓 Edición activa — Clic para bloquear el plano" : "🔒 Plano bloqueado — Clic para mover mesas"}
            >
              {isEditingPlano
                ? <Unlock className="h-3.5 w-3.5 text-amber-600 animate-bounce" />
                : <Lock className="h-3.5 w-3.5" />
              }
            </button>

            {isEditingPlano && (
              <button
                type="button"
                onClick={onReorganizarPlano}
                className="p-1.5 rounded-md border border-transparent bg-transparent text-slate-600 hover:bg-white hover:text-slate-900 hover:border-slate-200 transition-all cursor-pointer"
                title="🔄 Reorganizar mesas a la grilla por defecto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {layoutMode === "plano" && typeof onToggleMaximize === "function" && (
          <button
            type="button"
            onClick={onToggleMaximize}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95"
            title="Pantalla completa del plano"
          >
            <Maximize2 className="h-3.5 w-3.5 text-slate-500" />
            Ampliar
          </button>
        )}

        {isAdmin && (
          <>
            <button
              type="button"
              onClick={onUbicaciones}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95"
            >
              <Layers className="h-3.5 w-3.5 text-slate-500" />
              Ubicaciones
            </button>
            <button
              type="button"
              onClick={onNuevaMesa}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva mesa
            </button>
          </>
        )}
      </div>
    </div>
  );
}


