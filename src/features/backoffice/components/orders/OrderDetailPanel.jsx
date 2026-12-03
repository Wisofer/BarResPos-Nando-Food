import { ArrowLeft, MessageSquareText, Printer, XCircle } from "lucide-react";
import { formatCurrency } from "../../utils/currency.js";
import {
  pagoDescuentoAtribuidoCordobas,
  pagoDescuentoMotivo,
  pagoFecha,
  pagoMontoNetoCobradoCordobas,
  pagoTipo,
  pedidoDescuentoCobroCordobas,
  pedidoPagosLista,
  pedidoSubtotalConsumoCordobas,
  pedidoTotalNetoCobradoCordobas,
} from "../../utils/pedidoCobro.js";
import {
  orderStatusPillClass,
  formatDateTimeLabel,
  labelTipoPedido,
  isPedidoEstadoBloqueadoParaEdicion,
} from "../../utils/ordersViewFormatters.js";

export function OrderDetailPanel({
  error,
  detailOrder,
  isAdmin,
  busyAction,
  currencySymbol,
  onBack,
  onPrint,
  onCancelPedido,
}) {
  const createdAtLabel = formatDateTimeLabel(detailOrder.fechaCreacion);
  const paidAtLabel = formatDateTimeLabel(detailOrder.fechaPagado);
  const items = Array.isArray(detailOrder.items) ? detailOrder.items : [];
  const subtotalLines = items.reduce((acc, it) => acc + Number(it.monto || 0), 0);
  const subConsumoDetalle = pedidoSubtotalConsumoCordobas(detailOrder) || subtotalLines;
  const descCobroDetalle = pedidoDescuentoCobroCordobas(detailOrder);
  const netoCobradoDetalle = pedidoTotalNetoCobradoCordobas(detailOrder);
  const pagosDetalle = pedidoPagosLista(detailOrder);
  const estadoDetalle = String(detailOrder.estado || "Pendiente");
  const tipoLabel = labelTipoPedido(
    detailOrder.tipo ?? detailOrder.Tipo,
    detailOrder.origenPedido ?? detailOrder.OrigenPedido
  );
  const puedeCancelarPedido = isAdmin && !isPedidoEstadoBloqueadoParaEdicion(estadoDetalle);
  const hasObservaciones = Boolean(String(detailOrder.observaciones || "").trim());

  const clienteNombre =
    detailOrder.clienteNombre || detailOrder.cliente?.nombre || detailOrder.customer?.nombre || "";
  const clienteTelefono =
    detailOrder.clienteTelefono || detailOrder.cliente?.telefono || detailOrder.customer?.telefono || "";
  const destinoTexto = detailOrder.mesa
    ? `${tipoLabel} · ${detailOrder.mesa}`
    : clienteNombre
      ? `${tipoLabel} · ${clienteNombre}${clienteTelefono ? ` (${clienteTelefono})` : ""}`
      : tipoLabel;

  const paymentSummary =
    pagosDetalle.length > 0
      ? pagosDetalle.map((pg) => pagoTipo(pg)).join(" + ")
      : estadoDetalle === "Pagado"
        ? "Pagado"
        : "Pendiente de cobro";

  const finalTotal =
    estadoDetalle === "Pagado" && netoCobradoDetalle != null ? netoCobradoDetalle : subConsumoDetalle;

  const showSeparatePaidTime =
    paidAtLabel && paidAtLabel !== "—" && paidAtLabel !== createdAtLabel;

  return (
    <div className="mx-auto min-w-0 max-w-4xl space-y-4">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {/* Barra de acciones superior */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-indigo-600 active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          Volver
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {estadoDetalle !== "Cancelado" && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95"
            >
              <Printer className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              Imprimir ticket
            </button>
          )}

          {typeof onCancelPedido === "function" && puedeCancelarPedido && (
            <button
              type="button"
              onClick={onCancelPedido}
              disabled={busyAction}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 shadow-sm transition hover:bg-rose-50 disabled:opacity-50 active:scale-95"
            >
              <XCircle className="h-3.5 w-3.5 shrink-0" />
              Cancelar pedido
            </button>
          )}
        </div>
      </div>

      {/* Recibo minimalista estilo Stripe */}
      <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        {/* Hero del recibo */}
        <header className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {detailOrder.numero || `#${detailOrder.id}`}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderStatusPillClass(estadoDetalle)}`}
              >
                {estadoDetalle}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              <span className="font-medium text-slate-700">{destinoTexto}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>{detailOrder.mesero || "Sistema / Cajero"}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>{paymentSummary}</span>
            </p>
            <p className="text-xs tabular-nums text-slate-400">
              {createdAtLabel}
              {showSeparatePaidTime ? ` · Cobrado ${paidAtLabel}` : ""}
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {estadoDetalle === "Pagado" ? "Total pagado" : "Total del pedido"}
            </p>
            <p className="mt-0.5 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
              {formatCurrency(finalTotal, currencySymbol)}
            </p>
          </div>
        </header>

        {/* Líneas de productos */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="pb-3 pr-4">Producto ({items.length})</th>
                <th className="px-3 pb-3 text-center">Cant.</th>
                <th className="px-3 pb-3 text-right">P. unit.</th>
                <th className="pb-3 pl-3 text-right">Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {items.map((it) => (
                <tr key={it.id || `${it.servicioId}-${it.servicio}`}>
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-slate-900">
                      {it.servicio || <span className="italic text-slate-400">Desconocido</span>}
                    </p>
                    {it.notas ? (
                      <p className="mt-0.5 text-xs italic text-slate-400">{it.notas}</p>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-center tabular-nums text-slate-500">
                    {it.cantidad || 0}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums text-slate-500">
                    {formatCurrency(it.precioUnitario || 0, currencySymbol)}
                  </td>
                  <td className="whitespace-nowrap py-3.5 pl-3 text-right font-semibold tabular-nums text-slate-900">
                    {formatCurrency(it.monto || 0, currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {hasObservaciones && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-amber-50/60 px-4 py-3 text-sm">
            <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-slate-700">
              <span className="font-semibold text-amber-800">Observaciones: </span>
              {detailOrder.observaciones}
            </p>
          </div>
        )}

        {/* Pie financiero limpio */}
        <footer className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {pagosDetalle.length > 1 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Desglose de pagos
                </p>
                <div className="flex flex-wrap gap-2">
                  {pagosDetalle.map((pg, idx) => {
                    const pid = pg.id ?? pg.Id ?? `pago-${idx}`;
                    const netoP = pagoMontoNetoCobradoCordobas(pg);
                    const descA = pagoDescuentoAtribuidoCordobas(pg);
                    const motivo = pagoDescuentoMotivo(pg);
                    return (
                      <span
                        key={pid}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200/60"
                      >
                        <span className="font-medium text-slate-800">{pagoTipo(pg)}</span>
                        <span className="tabular-nums font-semibold text-slate-900">
                          {netoP != null ? formatCurrency(netoP, currencySymbol) : "—"}
                        </span>
                        {descA > 0.0001 && (
                          <span className="text-amber-700" title={motivo || undefined}>
                            (−{formatCurrency(descA, currencySymbol)})
                          </span>
                        )}
                        <span className="text-slate-400">· {formatDateTimeLabel(pagoFecha(pg))}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <dl className="w-full space-y-1.5 sm:w-64">
            {descCobroDetalle > 0.0001 && (
              <>
                <div className="flex items-center justify-between text-sm text-slate-500">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums text-slate-700">
                    {formatCurrency(subConsumoDetalle, currencySymbol)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-sm text-amber-700">
                  <dt>Descuento</dt>
                  <dd className="tabular-nums">−{formatCurrency(descCobroDetalle, currencySymbol)}</dd>
                </div>
              </>
            )}
            <div className="flex items-center justify-between pt-1 text-base font-bold text-slate-900">
              <dt>{estadoDetalle === "Pagado" ? "Total pagado" : "Total"}</dt>
              <dd className={`tabular-nums ${estadoDetalle === "Pagado" ? "text-emerald-600" : "text-slate-900"}`}>
                {formatCurrency(finalTotal, currencySymbol)}
              </dd>
            </div>
          </dl>
        </footer>
      </article>
    </div>
  );
}

