import React, { useState } from "react";
import { ChevronDown, ChevronUp, ClipboardList } from "lucide-react";
import { formatCurrency } from "../../utils/currency.js";
import { formatDateTime } from "../../utils/reportDates.js";
import { tableHorizontalScrollClass } from "../../utils/modalResponsiveClasses.js";

function rowMonto(r) {
  return Number(r.monto ?? r.Monto ?? 0);
}

export function CashierPendingOrders({ items = [], currencySymbol = "C$" }) {
  const [open, setOpen] = useState(true);
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return null;

  return (
    <article className="rounded-2xl border border-slate-200/80 border-l-4 border-l-amber-400 bg-white p-4 shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Cobros pendientes</h3>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 tabular-nums">
                {list.length}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {list.length} {list.length === 1 ? "orden pendiente de cobro" : "órdenes pendientes de cobro"}
            </p>
          </div>
        </div>
        {open ? <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" /> : <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />}
      </button>

      {open ? (
        <div className={`mt-3 border-t border-slate-100 pt-2 ${tableHorizontalScrollClass}`}>
          <table className="min-w-full text-sm">
            <thead className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-2 py-2">Documento</th>
                <th className="px-2 py-2">Mesa</th>
                <th className="px-2 py-2">Cliente</th>
                <th className="px-2 py-2">Estado</th>
                <th className="px-2 py-2 text-right">Monto</th>
                <th className="px-2 py-2 text-right">Creada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((r) => {
                const rawCliente = String(r.cliente ?? r.Cliente ?? "").trim();
                const showCliente = rawCliente && rawCliente.toLowerCase() !== "general";
                return (
                  <tr key={r.id ?? r.Id} className="text-slate-700 hover:bg-slate-50/70">
                    <td className="px-2 py-2.5 font-semibold text-slate-900 tabular-nums">
                      {r.numero ?? r.Numero ?? <span className="text-slate-400 italic font-normal">S/N</span>}
                    </td>
                    <td className="px-2 py-2.5 font-medium">
                      {r.mesa ?? r.Mesa ?? <span className="text-slate-400 italic text-xs">Para llevar</span>}
                    </td>
                    <td className="px-2 py-2.5">
                      {showCliente ? rawCliente : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-2 py-2.5">
                      <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                        {r.estado ?? r.Estado ?? "Pendiente"}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-right font-bold tabular-nums text-slate-900">
                      {formatCurrency(rowMonto(r), currencySymbol)}
                    </td>
                    <td className="px-2 py-2.5 text-right text-xs tabular-nums text-slate-400">
                      {formatDateTime(r.fechaCreacion ?? r.FechaCreacion)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </article>
  );
}
