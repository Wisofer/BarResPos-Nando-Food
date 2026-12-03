import React from "react";
import { BarChart3, ListChecks, ShieldCheck, Wallet } from "lucide-react";
import { formatCurrency } from "../../utils/currency.js";

export function CashierSummary({
  totalVentas,
  totalOrdenes,
  totalEfectivo,
  totalTarjeta,
  totalTransferencia,
  montoEsperadoCalculado,
  montoInicialActual,
  currencySymbol,
  onVerCobrosTurno,
  processing = false,
}) {
  const efectivo = Number(totalEfectivo || 0);
  const tarjeta = Number(totalTarjeta || 0);
  const transf = Number(totalTransferencia || 0);
  const ventas = Number(totalVentas || 0);
  const ordenes = Number(totalOrdenes || 0);
  const tarjetaMasTransf = tarjeta + transf;
  const fondo = Number(montoInicialActual || 0);

  const totalMetodos = efectivo + tarjetaMasTransf;
  const efectivoPct = totalMetodos > 0 ? (efectivo / totalMetodos) * 100 : 0;
  const tarjetaPct = totalMetodos > 0 ? (tarjetaMasTransf / totalMetodos) * 100 : 0;

  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  const efectivoOffset = circumference - (efectivoPct / 100) * circumference;
  const ventasFormatted = formatCurrency(ventas, currencySymbol);

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900 tracking-tight">Resumen del Día</h3>
        </div>
        {onVerCobrosTurno && (
          <button
            type="button"
            disabled={processing}
            onClick={onVerCobrosTurno}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition cursor-pointer disabled:opacity-50"
          >
            <ListChecks className="h-3.5 w-3.5" />
            Ver cobros de este turno
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[220px_1fr]">
        {/* Izquierda: Anillo central del total del día */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            <svg viewBox="0 0 184 184" className="h-44 w-44 -rotate-90">
              <circle
                cx="92"
                cy="92"
                r={radius}
                stroke={tarjetaPct > 0 ? "#6366f1" : "#f1f5f9"}
                strokeWidth="12"
                fill="transparent"
              />
              {efectivoPct > 0 && (
                <circle
                  cx="92"
                  cy="92"
                  r={radius}
                  stroke="#10b981"
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={`${circumference}`}
                  strokeDashoffset={`${efectivoOffset}`}
                  style={{ transition: "stroke-dashoffset 0.7s ease-in-out" }}
                  strokeLinecap={efectivoPct >= 99.5 ? "round" : "butt"}
                />
              )}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                Total del día
              </p>
              <p
                className={`mt-1.5 font-extrabold text-slate-900 leading-none tabular-nums ${
                  ventasFormatted.length > 11 ? "text-base" : "text-lg"
                }`}
              >
                {ventasFormatted}
              </p>
              <span className="mt-2 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                {ordenes} {ordenes === 1 ? "ticket" : "tickets"}
              </span>
            </div>
          </div>
        </div>

        {/* Derecha: Desglose de métodos + Monto esperado en caja */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Efectivo */}
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Efectivo
                </p>
                {totalMetodos > 0 && (
                  <span className="text-[11px] font-bold tabular-nums text-emerald-700">
                    {efectivoPct.toFixed(0)}%
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-emerald-950">
                {formatCurrency(efectivo, currencySymbol)}
              </p>
            </div>

            {/* Tarjeta + Transf */}
            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" />
                  Tarjeta + Transf
                </p>
                {totalMetodos > 0 && (
                  <span className="text-[11px] font-bold tabular-nums text-indigo-700">
                    {tarjetaPct.toFixed(0)}%
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-indigo-950">
                {formatCurrency(tarjetaMasTransf, currencySymbol)}
              </p>
              {tarjeta > 0 && transf > 0 && (
                <p className="mt-1 text-[11px] font-medium text-indigo-700/80 tabular-nums">
                  Tarj: {formatCurrency(tarjeta, currencySymbol)} · Transf: {formatCurrency(transf, currencySymbol)}
                </p>
              )}
            </div>
          </div>

          {/* Monto Esperado */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4">
            <div>
              <p className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                Monto esperado en caja (efectivo)
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-indigo-950">
                {formatCurrency(montoEsperadoCalculado, currencySymbol)}
              </p>
              {fondo > 0 && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 tabular-nums">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Fondo {formatCurrency(fondo, currencySymbol)} + Efectivo {formatCurrency(efectivo, currencySymbol)}
                  </span>
                </p>
              )}
            </div>
            <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-indigo-100">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
