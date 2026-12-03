import { Eye, MapPin, Pencil, Phone, Plus, Search, ShoppingBag, X } from "lucide-react";
import { ListSkeleton } from "../components/Skeletons.jsx";
import { CancelPedidoPinModal } from "../components/CancelPedidoPinModal.jsx";
import { formatCurrency } from "../utils/currency.js";

function statusClass(status) {
  if (status === "Listo") return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60";
  if (status === "Entregado") return "bg-blue-50 text-blue-700 ring-1 ring-blue-200/60";
  if (status === "Despacho") return "bg-violet-50 text-violet-700 ring-1 ring-violet-200/60";
  if (status === "Pagado") return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60";
  if (status === "Cancelado") return "bg-rose-50 text-rose-700 ring-1 ring-rose-200/60";
  return "bg-amber-50 text-amber-700 ring-1 ring-amber-200/60";
}

function formatDateTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "" };
  const date = d.toLocaleDateString("es-NI", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const time = d.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit", hour12: false });
  return { date, time };
}

function WhatsappIcon({ className = "h-4 w-4" }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className={className}>
      <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
    </svg>
  );
}

export function DeliveryListSection({
  cajaAbierta,
  listSearch,
  setListSearch,
  actionBusy,
  listLoading,
  listRows,
  currencySymbol,
  isCajeroOrAdmin,
  onNewDelivery,
  onViewSaved,
  onEditSaved,
  onSendWhatsapp,
  onOpenCancelPin,
  cancelDeliveryPin,
  onCloseCancelPin,
  onConfirmCancelPin,
}) {
  const isClosed = (row) => row.estado === "Pagado" || row.estado === "Cancelado";
  const activeRows = listRows.filter((row) => !isClosed(row));
  const historyRows = listRows.filter((row) => isClosed(row));

  return (
    <>
      <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        {/* Toolbar superior */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-sm text-slate-500">Gestión de pedidos a domicilio</p>
            {cajaAbierta === false && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                Caja cerrada
              </span>
            )}
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <label className="group relative inline-flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-500 transition focus-within:border-indigo-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100 sm:w-[290px]">
              <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
              <input
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Buscar código, cliente o teléfono"
                className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => void onNewDelivery()}
              disabled={actionBusy || !cajaAbierta}
              title={!cajaAbierta ? "Abre caja en el menú Caja para tomar pedidos" : undefined}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Nuevo pedido
            </button>
          </div>
        </div>

        {listLoading ? (
          <div className="py-4">
            <ListSkeleton rows={5} />
          </div>
        ) : listRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <ShoppingBag className="mx-auto mb-3 h-9 w-9 text-slate-300" />
            <p className="text-sm font-medium text-slate-600">
              {listSearch.trim() ? "Sin resultados para la búsqueda" : "Sin pedidos delivery todavía"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {listSearch.trim() ? "Prueba con otros términos" : "Crea tu primer pedido delivery"}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Bloque 1: Pedidos activos en tarjetas */}
            {activeRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    En curso ({activeRows.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {activeRows.map((x) => {
                    const dt = formatDateTime(x.createdAt);
                    const phone = String(x.customer?.telefono || "").trim();
                    const address = String(x.customer?.direccion || "").trim();
                    return (
                      <article
                        key={x.pedidoId}
                        className="flex flex-col justify-between rounded-xl border border-amber-200/80 border-t-4 border-t-amber-500 bg-amber-50/30 p-4 shadow-sm transition hover:shadow-md"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-slate-900">{x.codigo}</p>
                              <p className="text-[11px] tabular-nums text-slate-400">
                                {dt.date} · {dt.time}
                              </p>
                            </div>
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusClass(x.estado)}`}>
                              {x.estado || "En curso"}
                            </span>
                          </div>

                          <div className="space-y-1 text-xs">
                            <p className={`font-semibold ${x.customer?.nombre ? "text-slate-800" : "italic text-slate-400"}`}>
                              {x.customer?.nombre || "Cliente Eventual"}
                            </p>
                            {phone && (
                              <p className="inline-flex items-center gap-1.5 text-slate-600">
                                <Phone className="h-3 w-3 text-slate-400" />
                                <span>{phone}</span>
                              </p>
                            )}
                            {address && (
                              <p className="flex items-start gap-1.5 text-slate-500 line-clamp-2">
                                <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                                <span>{address}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-amber-100 pt-3">
                          <span className="text-base font-bold tabular-nums text-slate-900">
                            {formatCurrency(x.total, currencySymbol)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isCajeroOrAdmin && (
                              <button
                                type="button"
                                onClick={() => void onViewSaved(x)}
                                disabled={actionBusy}
                                title="Ver detalle"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void onEditSaved(x)}
                              disabled={actionBusy}
                              title="Editar pedido"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-indigo-600 disabled:opacity-40"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {phone && (
                              <button
                                type="button"
                                onClick={() => void onSendWhatsapp(x)}
                                disabled={actionBusy}
                                title="Enviar por WhatsApp"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 transition hover:bg-emerald-200 disabled:opacity-40"
                              >
                                <WhatsappIcon />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenCancelPin(x)}
                              disabled={actionBusy}
                              title="Cancelar pedido"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50 disabled:opacity-40"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bloque 2: Historial en tabla limpia y sin recortes */}
            {historyRows.length > 0 && (
              <div className="space-y-2.5">
                {activeRows.length > 0 && (
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Historial reciente ({historyRows.length})
                  </h3>
                )}
                <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Pedido</th>
                        <th className="px-4 py-3">Cliente</th>
                        <th className="px-4 py-3">Estado</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3">Fecha</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {historyRows.map((x) => {
                        const dt = formatDateTime(x.createdAt);
                        const phone = String(x.customer?.telefono || "").trim();
                        return (
                          <tr key={x.pedidoId} className="transition-colors hover:bg-slate-50/70">
                            <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                              {x.codigo}
                            </td>
                            <td className="px-4 py-3">
                              <p className={`font-medium ${x.customer?.nombre ? "text-slate-800" : "italic text-slate-400"}`}>
                                {x.customer?.nombre || "Cliente Eventual"}
                              </p>
                              {phone && (
                                <p className="text-xs tabular-nums text-slate-400">{phone}</p>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass(x.estado)}`}>
                                {x.estado || "—"}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                              {formatCurrency(x.total, currencySymbol)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                              <p className="text-xs font-medium text-slate-700">{dt.date}</p>
                              <p className="text-[11px] text-slate-400">{dt.time}</p>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                {isCajeroOrAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => void onViewSaved(x)}
                                    disabled={actionBusy}
                                    title="Ver detalle"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </button>
                                )}
                                {phone && (
                                  <button
                                    type="button"
                                    onClick={() => void onSendWhatsapp(x)}
                                    disabled={actionBusy}
                                    title="Enviar por WhatsApp"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 transition hover:bg-emerald-100 disabled:opacity-40"
                                  >
                                    <WhatsappIcon />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {cancelDeliveryPin.open && (
        <CancelPedidoPinModal
          open
          onClose={onCloseCancelPin}
          loading={actionBusy}
          title="Cancelar pedido delivery"
          message={
            cancelDeliveryPin.row
              ? `Pedido ${cancelDeliveryPin.row.codigo || cancelDeliveryPin.row.pedidoId}. Ingresa el PIN de autorización.`
              : "Ingresa el PIN de autorización."
          }
          onConfirm={onConfirmCancelPin}
        />
      )}
    </>
  );
}
