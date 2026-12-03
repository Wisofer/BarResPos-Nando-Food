import React from "react";
import { X } from "lucide-react";
import { formatCurrency } from "../../utils/currency.js";
import {
  cierreDetalleDiferencia,
  cierreDetalleFechaDisplay,
  cierreDetalleMediosPago,
  cierreDetalleMontoEsperado,
  cierreDetalleMontoInicial,
  cierreDetalleMontoRealNullable,
  cierreDetalleTexto,
  cierreDetalleTotalGeneral,
  diffAmountTextClass,
} from "../../utils/caja.js";

export function CierreDetallePanel({ detalle, currencySymbol = "C$", onClose }) {
  const diffVal = cierreDetalleDiferencia(detalle);
  const diffColor = diffAmountTextClass(diffVal);
  const { efectivo: efectivoDet, tarjeta: tarjetaDet, transferencia: transferDet } = cierreDetalleMediosPago(detalle);
  const usuarioTxt = cierreDetalleTexto(detalle, ["usuario", "Usuario"]);
  const observacionesTxt = cierreDetalleTexto(detalle, ["observaciones", "Observaciones"]);
  const fondoInicial = cierreDetalleMontoInicial(detalle);
  const ventasTotales = cierreDetalleTotalGeneral(detalle);
  const montoEsperado = cierreDetalleMontoEsperado(detalle);
  const montoReal = cierreDetalleMontoRealNullable(detalle);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Detalle del cierre</h2>
          <p className="mt-0.5 text-xs tabular-nums text-slate-500">
            Cierre #{detalle.id ?? detalle.Id ?? "No guardado"} · {cierreDetalleFechaDisplay(detalle)}
            {usuarioTxt ? ` · ${usuarioTxt}` : ""}
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Cerrar
          </button>
        ) : null}
      </div>

      {/* Sección 1: Arqueo de efectivo (sin huecos vacíos) */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Arqueo de efectivo
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Fondo inicial</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
              {formatCurrency(fondoInicial ?? 0, currencySymbol)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Ventas en efectivo</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
              {formatCurrency(efectivoDet ?? 0, currencySymbol)}
            </p>
          </div>
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-3.5">
            <p className="text-xs font-medium text-indigo-700">Esperado en caja</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-indigo-950">
              {formatCurrency(montoEsperado ?? 0, currencySymbol)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-500">Monto contado (real)</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
              {montoReal != null && Number.isFinite(Number(montoReal)) ? (
                formatCurrency(montoReal, currencySymbol)
              ) : (
                <span className="text-sm font-normal italic text-slate-400">Sin especificar</span>
              )}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-500">Diferencia (sobrante / faltante)</p>
            <p className={`mt-1 text-lg font-bold tabular-nums ${diffColor}`}>
              {diffVal != null && Number.isFinite(Number(diffVal)) ? (
                formatCurrency(diffVal, currencySymbol)
              ) : (
                <span className="text-sm font-normal italic text-slate-400">Sin especificar</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Sección 2: Ventas por método de pago */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Resumen por método de pago
        </p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
            <p className="text-xs font-medium text-slate-500">Efectivo</p>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
              {formatCurrency(efectivoDet ?? 0, currencySymbol)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
            <p className="text-xs font-medium text-slate-500">Tarjeta</p>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
              {formatCurrency(tarjetaDet ?? 0, currencySymbol)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
            <p className="text-xs font-medium text-slate-500">Transferencia</p>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
              {formatCurrency(transferDet ?? 0, currencySymbol)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-3">
            <p className="text-xs font-semibold text-emerald-800">Ventas totales</p>
            <p className="mt-1 text-base font-extrabold tabular-nums text-emerald-900">
              {formatCurrency(ventasTotales ?? 0, currencySymbol)}
            </p>
          </div>
        </div>
      </div>

      {observacionesTxt && (
        <div className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-3.5 text-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Observaciones</p>
          <p className="mt-1 text-slate-700">{observacionesTxt}</p>
        </div>
      )}
    </div>
  );
}
