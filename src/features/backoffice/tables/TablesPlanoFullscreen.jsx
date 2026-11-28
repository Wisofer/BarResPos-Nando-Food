import { Lock, Minimize2, RotateCcw, Unlock } from "lucide-react";
import { TablesMesasFloorPlan } from "./TablesMesasFloorPlan.jsx";

export function TablesPlanoFullscreen({
  totalTables,
  mesaStats,
  cajaAbierta,
  isAdmin,
  isEditingPlano,
  toggleEditingPlano,
  onReorganizarPlano,
  onExitFullscreen,
  mesasPlanoList,
  tableIllustration,
  activeTableMenu,
  setActiveTableMenu,
  onOpenPos,
  onOpenEdit,
  onRequestDelete,
  onRegisterReorganizar,
  onPositionsChange,
}) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-50 select-none font-sans text-slate-800">
      <header className="shrink-0 bg-white border-b border-slate-200 px-4 py-3.5 md:px-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-500" />
          <h2 className="text-lg font-extrabold tracking-tight text-slate-800 sm:text-xl flex items-center gap-2">
            📍 Plano de Distribución de Mesas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600">
            Total: <span className="font-bold text-slate-900">{totalTables}</span>
          </span>
          <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            Libres: <span className="font-bold text-emerald-950">{mesaStats.libres}</span>
          </span>
          <span className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700">
            Ocupadas: <span className="font-bold text-rose-950">{mesaStats.ocupadas}</span>
          </span>
          <span className="rounded-lg bg-violet-50 border border-violet-200 px-3 py-1.5 text-xs font-semibold text-violet-800">
            Reservadas: <span className="font-bold text-violet-950">{mesaStats.reservadas}</span>
          </span>
          <span
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
              cajaAbierta
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            Caja: {cajaAbierta ? "Abierta" : "Cerrada"}
          </span>

          {isAdmin && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 shadow-inner">
              <button
                type="button"
                onClick={toggleEditingPlano}
                className={`p-1.5 rounded-md border transition-all cursor-pointer ${
                  isEditingPlano
                    ? "border-amber-300 bg-amber-50 text-amber-700 ring-1 ring-amber-400/40 shadow-sm"
                    : "border-transparent bg-transparent text-slate-600 hover:bg-white hover:border-slate-200 hover:text-slate-900"
                }`}
                title={
                  isEditingPlano
                    ? "🔓 Edición activa — Clic para bloquear y guardar plano en el servidor"
                    : "🔒 Plano bloqueado — Clic para mover mesas"
                }
              >
                {isEditingPlano ? (
                  <Unlock className="h-3.5 w-3.5 text-amber-600 animate-bounce" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
              </button>
              {isEditingPlano && (
                <button
                  type="button"
                  onClick={onReorganizarPlano}
                  className="p-1.5 rounded-md border border-transparent bg-transparent text-slate-600 hover:bg-white hover:border-slate-200 hover:text-slate-900 transition-all cursor-pointer"
                  title="🔄 Reorganizar mesas a la grilla por defecto"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onExitFullscreen}
            className="ml-2 rounded-lg bg-slate-100 border border-slate-200 hover:bg-slate-200 active:scale-95 px-4 py-2 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition duration-150 ease-in-out shadow-sm cursor-pointer"
            title="Salir de pantalla completa (Esc)"
          >
            <Minimize2 className="h-3.5 w-3.5 text-slate-600" />
            Salir
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 min-w-0 flex flex-col bg-slate-50 relative">
        <TablesMesasFloorPlan
          tables={mesasPlanoList}
          cajaAbierta={cajaAbierta}
          isAdmin={isAdmin}
          tableIllustration={tableIllustration}
          activeTableMenu={activeTableMenu}
          setActiveTableMenu={setActiveTableMenu}
          onOpenPos={onOpenPos}
          onOpenEdit={onOpenEdit}
          onRequestDelete={onRequestDelete}
          isFullscreen={true}
          isEditingPlano={isEditingPlano}
          onRegisterReorganizar={onRegisterReorganizar}
          onPositionsChange={onPositionsChange}
        />
      </div>
    </div>
  );
}
