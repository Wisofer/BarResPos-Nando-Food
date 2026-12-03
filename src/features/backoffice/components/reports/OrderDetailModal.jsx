import { Modal } from "../../../../components/ui/Modal.jsx";
import { formatCurrency } from "../../utils/currency.js";
import { formatDateTime } from "../../utils/reportDates.js";
import { reporteMetodoPagoLabel } from "../../utils/reportUtils.js";
import { tableHorizontalScrollClass } from "../../utils/modalResponsiveClasses.js";
import { opcionesResumenSoloTextoOpcion } from "../../utils/productoOpciones.js";

export function OrderDetailModal({ open, onClose, loading, data }) {
  const d = data || {};
  return (
    <Modal open={open} onClose={onClose} title={d.numero ? `Detalle de venta · ${d.numero}` : "Detalle de venta"} size="xl">
      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">Cargando detalle...</p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-sm sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Fecha</p>
              <p className="mt-0.5 font-semibold text-slate-900">{formatDateTime(d.fecha)}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Origen / Ref.</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {d.origen?.toLowerCase() === "mesa" && d.referenciaOrigen && d.referenciaOrigen !== "-" ? (
                  d.referenciaOrigen
                ) : (
                  <>
                    <span className="capitalize">{d.origen || "—"}</span>
                    {d.referenciaOrigen && d.referenciaOrigen !== "-" ? <span className="font-normal text-slate-500"> · {d.referenciaOrigen}</span> : null}
                  </>
                )}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Atendido por</p>
              <p className={`mt-0.5 font-semibold ${d.mesero ? "text-slate-900" : "font-normal text-slate-400"}`}>
                {d.mesero || "Sistema / Cajero"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Método</p>
              <p className="mt-0.5 font-semibold text-slate-900">{reporteMetodoPagoLabel(d.metodoPago)}</p>
            </div>
          </div>

          <div className={tableHorizontalScrollClass}>
            <table className="min-w-full text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Producto</th>
                  <th className="px-4 py-2.5">Cantidad</th>
                  <th className="px-4 py-2.5 text-right">P. unitario</th>
                  <th className="px-4 py-2.5 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(d.items || []).length ? (
                  (d.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <span>{it.producto || "—"}</span>
                        {it.variante && (
                          <span className="ml-1.5 text-xs font-normal text-slate-400">— {it.variante}</span>
                        )}
                        {it.opcionesResumen ? (
                          <div className="mt-0.5 text-[11px] font-medium leading-tight text-indigo-600">
                            {opcionesResumenSoloTextoOpcion(it.opcionesResumen)}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-600">{it.cantidad ?? 0}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">{formatCurrency(it.precioUnitario ?? 0)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{formatCurrency(it.monto ?? 0)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                      No hay líneas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end pt-1">
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-2.5 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Total cobrado</p>
              <p className="text-lg font-bold tabular-nums text-emerald-800">{formatCurrency(d.totalCobrado ?? 0)}</p>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
