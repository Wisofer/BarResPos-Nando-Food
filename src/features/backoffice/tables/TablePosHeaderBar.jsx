import { ArrowLeft, ArrowRightLeft, Bookmark } from "lucide-react";
import { mesaEsReservada, normalizeMesaEstado } from "./mesaVisual.js";

export function TablePosHeaderBar({
  posTable,
  posOrderId,
  posCartLength,
  posActionBusy,
  cajaAbierta,
  posCategories,
  posCategory,
  setPosCategory,
  onReservarMesa,
  onLiberarReserva,
  onOpenMoveOrder,
  onOpenSplitOrder,
  onClosePosView,
}) {
  return (
    <>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onClosePosView}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            title="Volver a mesas"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-800">
              {String(posTable.zone || "").toUpperCase()} | {posTable.displayId}
            </h2>
            {mesaEsReservada(posTable) && !posOrderId ? (
              <p className="mt-0.5 text-xs text-violet-800">
                Mesa <strong>reservada</strong>. Agrega productos a la orden para pasarla a{" "}
                <strong className="text-rose-700">ocupada</strong>.
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-shrink-0 flex-wrap items-center justify-end gap-2">
          {!posOrderId && normalizeMesaEstado(posTable.status) === "Libre" && (
            <button
              type="button"
              onClick={() => void onReservarMesa()}
              disabled={posActionBusy || !cajaAbierta}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-800 bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Bookmark className="h-3.5 w-3.5 shrink-0" />
              Reservar mesa
            </button>
          )}
          {!posOrderId && mesaEsReservada(posTable) && (
            <button
              type="button"
              onClick={() => void onLiberarReserva()}
              disabled={posActionBusy || !cajaAbierta}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Quitar reserva
            </button>
          )}
          {posOrderId && (
            <button
              type="button"
              onClick={() => void onOpenMoveOrder()}
              disabled={posActionBusy}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
              Trasladar pedido
            </button>
          )}
          {posCartLength >= 1 && (
            <button
              type="button"
              onClick={onOpenSplitOrder}
              disabled={posActionBusy}
              className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-900 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 3h5v5" />
                <path d="M8 3H3v5" />
                <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />
                <path d="m15 9 6-6" />
              </svg>
              Separar cuenta
            </button>
          )}
        </div>
      </div>

      <div className="mb-3 overflow-x-auto rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm p-2 shadow-sm">
        <div className="flex w-max min-w-full gap-2">
          <button
            type="button"
            onClick={() => setPosCategory("")}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-[11px] font-bold transition-all duration-200 ${
              !posCategory ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            TODOS
          </button>
          {posCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPosCategory(String(c.id))}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-[11px] font-bold transition-all duration-200 ${
                String(posCategory) === String(c.id)
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {(c.nombre || c.descripcion || "Categoria").toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
