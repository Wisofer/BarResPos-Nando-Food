import React from "react";
import { Boxes, Eye } from "lucide-react";
import { ReportsTableSkeleton } from "../Skeletons.jsx";
import { formatCurrency } from "../../utils/currency.js";
import { formatDateTime } from "../../utils/reportDates.js";
import { reporteFilaMontoCategoria, reporteFilaNombreCategoria } from "../../utils/reportUtils.js";
import {
  cierreFechaRaw,
  cierreHistorialDiferencia,
  cierreHistorialMontoInicial,
  cierreHistorialMontoEsperado,
  cierreHistorialMontoReal,
  cierreHistorialTotalVentas,
  cierreId,
} from "../../utils/caja.js";

function EmptyRow({ colSpan, loading, hint }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-8 text-center text-sm text-slate-500">
        {loading ? "Cargando…" : "Sin resultados."}
        {!loading && hint ? <p className="mt-2 max-w-md text-xs text-slate-400">{hint}</p> : null}
      </td>
    </tr>
  );
}

export function ReportTables({
  activeReport,
  loading,
  reportData,
  ventasRows,
  productosTopRows,
  meserosRows,
  categoriasRows,
  movimientosRows,
  onOpenVentaDetail,
  onOpenCategoriaProductos,
  currencySymbol = "C$",
}) {
  if (loading) {
    return <ReportsTableSkeleton rows={5} />;
  }

  if (activeReport === "ventas") {
    return (
      <div className="w-full overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Fecha</th>
              <th className="px-4 py-3 font-semibold">Documento</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Método</th>
              <th className="px-4 py-3 font-semibold">Moneda</th>
              <th className="px-4 py-3 font-semibold">Total</th>
              <th className="px-5 py-3 font-semibold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ventasRows.length ? (
              ventasRows.map((x, idx) => {
                const estadoStr = String(x.estado ?? x.Estado ?? "Desconocido");
                const isPagado = estadoStr.toLowerCase() === "pagado";
                return (
                  <tr key={`${x.id ?? x.Id ?? idx}-${idx}`} className="group transition-colors hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatDateTime(x.fecha ?? x.Fecha ?? x.fechaVenta ?? x.FechaVenta ?? x.fechaCierre ?? x.FechaCierre)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{x.numero ?? x.Numero ?? <span className="text-slate-400 font-normal">—</span>}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${isPagado ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70" : "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/70"}`}>
                        {estadoStr}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{x.metodoPago ?? x.MetodoPago ?? <span className="text-slate-400">—</span>}</td>
                    <td className="px-4 py-3.5 text-slate-600">{x.moneda ?? x.Moneda ?? <span className="text-slate-400">—</span>}</td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                      {formatCurrency(x.totalCobrado ?? x.TotalCobrado ?? x.total ?? x.Total ?? 0, currencySymbol)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenVentaDetail(x.id ?? x.Id ?? x.ventaId ?? x.VentaId)}
                        className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                        title="Ver detalle"
                        aria-label="Ver detalle de la venta"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <EmptyRow colSpan={7} />
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (activeReport === "productos-top") {
    return (
      <div className="w-full overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Producto</th>
              <th className="px-4 py-3 font-semibold">Cantidad</th>
              <th className="px-5 py-3 font-semibold text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {productosTopRows.length ? (
              productosTopRows.map((x, idx) => (
                <tr key={idx} className="group transition-colors hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {idx < 3 && (
                      <span
                        className={`mr-2.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 text-[11px] font-bold ${
                          idx === 0
                            ? "bg-amber-100 text-amber-800"
                            : idx === 1
                              ? "bg-slate-200 text-slate-700"
                              : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                    )}
                    {x.producto || x.nombre || "—"}
                  </td>
                  <td className="px-4 py-3.5 font-medium tabular-nums text-slate-600">{x.cantidad ?? x.unidades ?? 0}</td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-900">{formatCurrency(x.total ?? x.venta ?? 0, currencySymbol)}</td>
                </tr>
              ))
            ) : (
              <EmptyRow colSpan={3} />
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (activeReport === "meseros") {
    return (
      <div className="w-full overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Mesero</th>
              <th className="px-4 py-3 font-semibold">Ventas</th>
              <th className="px-4 py-3 font-semibold">Total</th>
              <th className="px-5 py-3 font-semibold text-right">Ticket Promedio</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {meserosRows.length ? (
              meserosRows.map((x, idx) => (
                <tr key={idx} className="group transition-colors hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {idx === 0 && (
                      <span className="mr-2.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800" title="Mejor vendedor">
                        #1
                      </span>
                    )}
                    {x.mesero || x.vendedor || x.usuario || <span className="text-slate-400 font-normal">Sistema / Cajero</span>}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-slate-600">{x.cantidadOrdenes ?? x.CantidadOrdenes ?? x.cantidadVentas ?? x.ordenes ?? 0}</td>
                  <td className="px-4 py-3.5 font-semibold tabular-nums text-emerald-600">{formatCurrency(x.totalNeto ?? x.TotalNeto ?? x.total ?? x.monto ?? 0, currencySymbol)}</td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-700">{formatCurrency(x.promedioTicket ?? x.PromedioTicket ?? 0, currencySymbol)}</td>
                </tr>
              ))
            ) : (
              <EmptyRow colSpan={4} />
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (activeReport === "categorias") {
    return (
      <div className="w-full overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Categoría</th>
              <th className="px-4 py-3 font-semibold">Cantidad</th>
              <th className="px-4 py-3 font-semibold">Total</th>
              <th className="px-5 py-3 font-semibold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categoriasRows.length ? (
              categoriasRows.map((x, idx) => (
                <tr key={idx} className="group transition-colors hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{reporteFilaNombreCategoria(x)}</td>
                  <td className="px-4 py-3.5 tabular-nums text-slate-600">{x.cantidad ?? x.Cantidad ?? 0}</td>
                  <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">{formatCurrency(reporteFilaMontoCategoria(x), currencySymbol)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenCategoriaProductos(x)}
                      className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                      title="Ver productos"
                      aria-label="Ver productos de la categoría"
                    >
                      <Boxes className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <EmptyRow colSpan={4} />
            )}
          </tbody>
        </table>
      </div>
    );
  }

  if (activeReport === "caja") {
    const rows = reportData.cajaHistorial || [];
    return (
      <div className="w-full overflow-x-auto">
        <table className="min-w-[980px] w-full text-left text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Cierre</th>
              <th className="px-4 py-3 font-semibold">Fecha</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold text-right">Apertura</th>
              <th className="px-4 py-3 font-semibold text-right">Ventas</th>
              <th className="px-4 py-3 font-semibold text-right">Esperado</th>
              <th className="px-4 py-3 font-semibold text-right">Contado</th>
              <th className="px-5 py-3 font-semibold text-right">Diferencia</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length ? (
              rows.map((row, idx) => {
                const diff = cierreHistorialDiferencia(row);
                const real = cierreHistorialMontoReal(row);
                const diffClass =
                  diff == null
                    ? "text-slate-500"
                    : diff < 0
                      ? "text-red-600"
                      : diff > 0
                        ? "text-emerald-600"
                        : "text-slate-700";
                return (
                  <React.Fragment key={cierreId(row) ?? idx}>
                    <tr className="group transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 font-semibold text-slate-500">#{cierreId(row) ?? <span className="text-slate-400 font-normal">—</span>}</td>
                      <td className="px-4 py-3.5 font-medium text-slate-600">
                        {cierreFechaRaw(row) ? String(cierreFechaRaw(row)).slice(0, 10) : <span className="text-slate-400 font-normal">—</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {row.estado || row.Estado || "Desconocido"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium tabular-nums text-slate-600">
                        {formatCurrency(cierreHistorialMontoInicial(row), currencySymbol)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                        {formatCurrency(cierreHistorialTotalVentas(row), currencySymbol)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium tabular-nums text-slate-600">
                        {formatCurrency(cierreHistorialMontoEsperado(row), currencySymbol)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                        {real == null ? <span className="text-slate-400 font-normal">{formatCurrency(0, currencySymbol)}</span> : formatCurrency(real, currencySymbol)}
                      </td>
                      <td className={`px-5 py-3.5 text-right font-semibold tabular-nums ${diffClass}`}>
                        {diff == null ? <span className="text-slate-400 font-normal">{formatCurrency(0, currencySymbol)}</span> : formatCurrency(diff, currencySymbol)}
                        {diff != null && diff < 0 && <span className="ml-1 text-xs">⚠️</span>}
                        {diff != null && diff === 0 && <span className="ml-1 text-xs">✅</span>}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/40 border-b border-slate-100">
                      <td colSpan={3} className="px-5 py-2"></td>
                      <td colSpan={5} className="px-5 py-2 text-right text-xs text-slate-500">
                        <span className="mr-3 font-medium text-emerald-600/80">Efectivo: {formatCurrency(row.totalEfectivo || row.TotalEfectivo || 0, currencySymbol)}</span>
                        <span className="mr-3 font-medium text-blue-600/80">Tarjeta: {formatCurrency(row.totalTarjeta || row.TotalTarjeta || 0, currencySymbol)}</span>
                        <span className="font-medium text-purple-600/80">Transferencia: {formatCurrency(row.totalTransferencia || row.TotalTransferencia || 0, currencySymbol)}</span>
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })
            ) : (
              <EmptyRow colSpan={8} />
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3 font-semibold">Fecha</th>
            <th className="px-4 py-3 font-semibold">Producto</th>
            <th className="px-4 py-3 font-semibold">Categoría</th>
            <th className="px-4 py-3 font-semibold">Movimiento</th>
            <th className="px-5 py-3 font-semibold text-right">Cantidad</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {movimientosRows.length ? (
            movimientosRows.map((x, idx) => (
              <tr key={idx} className="group transition-colors hover:bg-slate-50/80">
                <td className="px-5 py-3.5 text-slate-600">{formatDateTime(x.fecha)}</td>
                <td className="px-4 py-3.5 font-semibold text-slate-900">{x.productoNombre || "—"}</td>
                <td className="px-4 py-3.5">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${x.categoriaProducto === "Cocina" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"}`}>
                    {x.categoriaProducto || "—"}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  <span className={`font-medium ${x.tipo === "Entrada" ? "text-emerald-600" : "text-rose-600"}`}>
                    {x.tipo || "—"}
                  </span>
                  {x.subtipo && <span className="ml-1 text-xs text-slate-400">({x.subtipo})</span>}
                </td>
                <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-900">{x.cantidad ?? 0}</td>
              </tr>
            ))
          ) : (
            <EmptyRow colSpan={5} />
          )}
        </tbody>
      </table>
    </div>
  );
}
