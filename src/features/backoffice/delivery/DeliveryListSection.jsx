import { Eye, Pencil, Search, ShoppingBag, X } from "lucide-react";
import { ListSkeleton } from "../components/Skeletons.jsx";
import { CancelPedidoPinModal } from "../components/CancelPedidoPinModal.jsx";
import { formatCurrency } from "../utils/currency.js";

function statusClass(status) {
  if (status === "Listo") return "bg-emerald-50 text-emerald-700";
  if (status === "Entregado") return "bg-blue-50 text-blue-700";
  if (status === "Despacho") return "bg-violet-50 text-violet-700";
  if (status === "Pagado") return "bg-emerald-50 text-emerald-700";
  if (status === "Cancelado") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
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
  return (
    <>
      <section className="space-y-5 rounded-2xl border border-slate-200/60 bg-white/80 backdrop-blur-sm p-5 shadow-lg shadow-slate-200/40">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">Delivery</h2>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                  cajaAbierta ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                }`}
              >
                <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${cajaAbierta ? "bg-emerald-500" : "bg-rose-500"}`} />
                Caja: {cajaAbierta ? "Abierta" : "Cerrada"}
              </span>
            </div>
            <p className="text-sm text-slate-500">Gestión de pedidos a domicilio</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <label className="group relative inline-flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-500 transition-all duration-200 focus-within:border-indigo-300 focus-within:bg-white focus-within:shadow-md sm:w-[320px]">
              <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
              <input
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Buscar código, cliente o teléfono"
                className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 outline-none transition-all"
              />
            </label>
            <button
              type="button"
              onClick={() => void onNewDelivery()}
              disabled={actionBusy || !cajaAbierta}
              title={!cajaAbierta ? "Abrí caja en el menú Caja para tomar pedidos" : undefined}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all duration-200 hover:from-emerald-600 hover:to-emerald-700 hover:shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <ShoppingBag className="h-4 w-4" />
              Nuevo pedido
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-sm">
          <table className="min-w-[920px] w-full text-sm">
            <thead className="bg-gradient-to-b from-slate-50 to-slate-100/50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4">Código</th>
                <th className="px-5 py-4">Cliente</th>
                <th className="px-5 py-4">Teléfono</th>
                <th className="px-5 py-4">Estado</th>
                <th className="px-5 py-4 text-right">Total</th>
                <th className="px-5 py-4">Hora</th>
                <th className="px-5 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/60">
              {listLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8">
                    <ListSkeleton rows={5} />
                  </td>
                </tr>
              ) : listRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                    <p className="text-sm font-medium text-slate-500">
                      {listSearch.trim() ? "Sin resultados para la búsqueda" : "Sin pedidos delivery todavía"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {listSearch.trim() ? "Probá con otros términos" : "Creá tu primer pedido delivery"}
                    </p>
                  </td>
                </tr>
              ) : (
                listRows.map((x) => (
                  <tr key={x.pedidoId} className="group transition-all duration-200 hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-900">{x.codigo}</p>
                        <p className="text-xs text-slate-400">ID {x.pedidoId}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center">
                        <span className={`font-medium ${x.customer?.nombre ? "text-slate-700" : "text-slate-400 italic"}`}>
                          {x.customer?.nombre || "Cliente Eventual"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {x.customer?.telefono ? (
                        <span className="text-slate-600">{x.customer.telefono}</span>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Sin contacto</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusClass(x.estado)}`}>
                        {x.estado || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(x.total, currencySymbol)}
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {new Date(x.createdAt).toLocaleTimeString("es-NI", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        })}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {isCajeroOrAdmin && (
                          <button
                            type="button"
                            onClick={() => void onViewSaved(x)}
                            disabled={actionBusy}
                            title="Ver detalle"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-all duration-200 hover:bg-slate-200 hover:text-slate-800 disabled:opacity-40"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onEditSaved(x)}
                          disabled={actionBusy || x.estado === "Pagado" || x.estado === "Cancelado"}
                          title="Editar pedido"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-all duration-200 hover:bg-slate-200 hover:text-slate-800 disabled:opacity-40"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onSendWhatsapp(x)}
                          disabled={actionBusy || !String(x.customer?.telefono || "").trim()}
                          title="Enviar por WhatsApp"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 transition-all duration-200 hover:bg-emerald-200 hover:text-emerald-700 disabled:opacity-40"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
                            <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCancelPin(x)}
                          disabled={actionBusy || x.estado === "Pagado" || x.estado === "Cancelado"}
                          title="Cancelar pedido"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-600 transition-all duration-200 hover:bg-rose-200 hover:text-rose-700 disabled:opacity-40"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {cancelDeliveryPin.open && (
        <CancelPedidoPinModal
          open
          onClose={onCloseCancelPin}
          loading={actionBusy}
          title="Cancelar pedido delivery"
          message={
            cancelDeliveryPin.row
              ? `Pedido ${cancelDeliveryPin.row.codigo || cancelDeliveryPin.row.pedidoId}. Ingresá el PIN de autorización.`
              : "Ingresá el PIN de autorización."
          }
          onConfirm={onConfirmCancelPin}
        />
      )}
    </>
  );
}
