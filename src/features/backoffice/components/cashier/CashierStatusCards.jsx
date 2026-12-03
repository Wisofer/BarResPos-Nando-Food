import React from "react";
import { Lock, RefreshCw, Unlock } from "lucide-react";
import { formatCurrency } from "../../utils/currency.js";
import { cierreHistorialMontoReal, cierreHistorialTotalVentas } from "../../utils/caja.js";

export function CashierStatusCards({
  cajaAbierta,
  setShowApertura,
  setShowCierreForm,
  onRefresh,
  processing = false,
  latestCierre = null,
  currencySymbol = "C$",
}) {
  if (!cajaAbierta) {
    const ultimoContado = latestCierre ? cierreHistorialMontoReal(latestCierre) : null;
    const ultimaVenta = latestCierre ? cierreHistorialTotalVentas(latestCierre) : null;
    const montoRef = ultimoContado ?? ultimaVenta;

    return (
      <div className="mx-auto max-w-md py-4">
        <article className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <Lock className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">Caja Cerrada</h2>
          <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
            Abre la caja registradora con el fondo inicial para habilitar cobros en mesas y delivery.
          </p>

          {montoRef != null && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-3.5 py-1 text-xs text-slate-600">
              <span>Último cierre:</span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatCurrency(montoRef, currencySymbol)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowApertura(true)}
            className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3 text-xs font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.99] cursor-pointer"
          >
            Abrir Caja Registradora
          </button>
        </article>
      </div>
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
                setShowCierreForm(true);
                if (onRefresh) onRefresh();
              }}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition shadow-sm hover:bg-rose-700 active:scale-95 cursor-pointer"
            >
              Cerrar turno de caja
            </button>
          </div>
        </div>
      </article>
    );
  }

  return null;
}
