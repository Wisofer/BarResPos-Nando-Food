import React from "react";
import { Lock, RefreshCw, Unlock } from "lucide-react";

export function CashierStatusCards({
  cajaAbierta,
  showApertura,
  setShowApertura,
  showCierreForm,
  setShowCierreForm,
  onRefresh,
  processing = false,
}) {
  if (!cajaAbierta && !showApertura) {
    return (
      <article className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-sm relative overflow-hidden">
        <div className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Turno cerrado
        </div>
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Lock className="h-8 w-8" strokeWidth={1.6} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Caja Cerrada</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
          Abre la caja registradora con el fondo inicial para comenzar a cobrar pedidos.
        </p>
        <button
          type="button"
          onClick={() => setShowApertura(true)}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm active:scale-95 transition cursor-pointer"
        >
          Abrir Caja Registradora
        </button>
      </article>
    );
  }

  if (cajaAbierta) {
    return (
      <article className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Unlock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  Turno de caja abierto
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Activo
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Listo para cobros, arqueo parcial o cierre de jornada.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                disabled={processing}
                onClick={() => onRefresh()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition cursor-pointer disabled:opacity-50"
                title="Recargar totales de caja desde el servidor"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${processing ? "animate-spin" : ""}`} />
                Actualizar
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const next = !showCierreForm;
                setShowCierreForm(next);
                if (next && onRefresh) onRefresh();
              }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition shadow-sm active:scale-95 cursor-pointer ${
                showCierreForm
                  ? "bg-slate-700 hover:bg-slate-800 text-white"
                  : "bg-rose-600 hover:bg-rose-700 text-white"
              }`}
            >
              {showCierreForm ? "Ocultar arqueo" : "Cerrar turno de caja"}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return null;
}
