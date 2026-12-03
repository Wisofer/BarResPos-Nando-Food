import React from "react";
import { Eye, FileSpreadsheet, History, Printer } from "lucide-react";
import { BackofficeDialog } from "../BackofficeDialog.jsx";
import { formatCurrency } from "../../utils/currency.js";
import {
  cierreFechaRaw,
  cierreHistorialDiferencia,
  cierreHistorialMontoInicial,
  cierreHistorialMontoReal,
  cierreHistorialTotalVentas,
  cierreId,
} from "../../utils/caja.js";
import { CierreDetallePanel } from "./CierreDetallePanel.jsx";
import { backofficeApi } from "../../services/backofficeApi.js";
import { useSnackbar } from "../../../../contexts/SnackbarContext.jsx";

export function CashierHistory({
  historial,
  historialPage,
  historialTotalPages,
  loadAll,
  loadDetalleCierre,
  cierreDetalle,
  clearCierreDetalle,
  processing,
  currencySymbol,
  onExportExcel,
  exportingExcel,
}) {
  const snackbar = useSnackbar();

  const handleImprimir = async (id) => {
    try {
      await backofficeApi.cajaImprimirCorte(id);
      snackbar.success("Corte enviado a impresión térmica.");
    } catch (e) {
      snackbar.error(e?.message || "No se pudo imprimir el corte de caja.");
    }
  };

  return (
    <>
      <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <History className="h-4 w-4" aria-hidden />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Historial de cierres</h3>
              <p className="text-xs text-slate-500">Arqueos y turnos anteriores.</p>
            </div>
          </div>
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              disabled={exportingExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              {exportingExcel ? "Exportando..." : "Exportar Excel"}
            </button>
          )}
        </div>

        <div>
          {historial.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">No hay cierres registrados.</p>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Cierre</th>
                    <th className="px-4 py-3 font-semibold">Fecha</th>
                    <th className="px-4 py-3 font-semibold text-right">Apertura</th>
                    <th className="px-4 py-3 font-semibold text-right">Ventas</th>
                    <th className="px-4 py-3 font-semibold text-right">Contado</th>
                    <th className="px-4 py-3 font-semibold text-right">Diferencia</th>
                    <th className="px-5 py-3 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historial.map((item, i) => {
                    const cid = cierreId(item) ?? i + 1;
                    const rawFecha = cierreFechaRaw(item);
                    const d = rawFecha ? new Date(rawFecha) : null;
                    const fechaFormatted =
                      d && !Number.isNaN(d.getTime())
                        ? d.toLocaleString("es-NI", { dateStyle: "short", timeStyle: "short" })
                        : String(rawFecha || "").slice(0, 16).replace("T", " ");
                    const apertura = cierreHistorialMontoInicial(item);
                    const ventas = cierreHistorialTotalVentas(item);
                    const contado = cierreHistorialMontoReal(item);
                    const diff = cierreHistorialDiferencia(item);
                    const diffClass =
                      diff == null
                        ? "text-slate-400"
                        : diff < 0
                          ? "text-rose-600"
                          : diff > 0
                            ? "text-emerald-600"
                            : "text-slate-600";

                    return (
                      <tr key={cid} className="transition-colors hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">#{cid}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-500">{fechaFormatted || "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-slate-600">
                          {formatCurrency(apertura ?? 0, currencySymbol)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium tabular-nums text-slate-800">
                          {formatCurrency(ventas ?? 0, currencySymbol)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                          {contado != null ? formatCurrency(contado, currencySymbol) : "—"}
                        </td>
                        <td className={`whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums ${diffClass}`}>
                          {diff != null ? formatCurrency(diff, currencySymbol) : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => loadDetalleCierre(cierreId(item))}
                              disabled={cierreId(item) == null || processing}
                              title="Ver detalle"
                              aria-label={`Ver detalle cierre ${cid}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50 cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleImprimir(cierreId(item))}
                              disabled={cierreId(item) == null || processing}
                              title="Imprimir Corte Z"
                              aria-label={`Imprimir cierre ${cid}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 cursor-pointer"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

            {historialTotalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => loadAll(Math.max(1, historialPage - 1))}
                  disabled={historialPage <= 1 || processing}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Anterior
                </button>
                <span className="text-xs font-medium text-slate-500">
                  Página {historialPage} de {historialTotalPages}
                </span>
                <button
                  type="button"
                  onClick={() => loadAll(Math.min(historialTotalPages, historialPage + 1))}
                  disabled={historialPage >= historialTotalPages || processing}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Siguiente
                </button>
              </div>
            )}
        </div>
      </article>

      {cierreDetalle ? (
        <BackofficeDialog maxWidthClass="max-w-2xl" onBackdropClick={() => clearCierreDetalle?.()}>
          <CierreDetallePanel detalle={cierreDetalle} currencySymbol={currencySymbol} onClose={() => clearCierreDetalle?.()} />
        </BackofficeDialog>
      ) : null}
    </>
  );
}
