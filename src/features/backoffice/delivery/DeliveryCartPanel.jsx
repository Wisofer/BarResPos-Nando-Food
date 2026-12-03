import { ChefHat, Lock, Minus, Plus, Printer, Save, Trash2, XCircle } from "lucide-react";
import { ListSkeleton } from "../components/Skeletons.jsx";
import { formatCurrency } from "../utils/currency.js";
import { parsePosBackendLineId } from "../utils/posPedido.js";

export function DeliveryCartPanel({
  loading,
  cart,
  subtotal,
  currencySymbol,
  isPedidoBloqueado,
  cajaAbierta,
  actionBusy,
  saleProcessing,
  isCajeroOrAdmin,
  onChangeLineNota,
  onUpdateQty,
  onRemoveLine,
  onCancelar,
  onImprimirCuenta,
  onEnviarCocina,
  onProcesarOrden,
  onGuardar,
}) {
  return (
    <article className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-sm p-4 shadow-lg shadow-slate-200/50">
      <h3 className="mb-3 text-sm font-bold text-slate-800">Orden</h3>
      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-100">
        {loading ? (
          <ListSkeleton rows={6} />
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-left text-slate-600">
              <tr>
                <th className="px-2 py-2">Producto</th>
                <th className="w-[min(28vw,9rem)] px-1 py-2">Nota</th>
                <th className="px-2 py-2">CNT</th>
                <th className="px-2 py-2">P/U</th>
                <th className="px-2 py-2">PT</th>
              </tr>
            </thead>
            <tbody>
              {cart.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-2 py-6 text-center text-slate-500">
                    Sin productos en la orden.
                  </td>
                </tr>
              )}
              {cart.map((item) => {
                const isSentLine =
                  item.estado !== "Pending" &&
                  item.estado !== "Pendiente" &&
                  parsePosBackendLineId(item.lineId) !== null;
                return (
                  <tr key={item.lineId ?? item.id} className="border-t border-slate-100">
                    <td className="px-2 py-2 align-middle">
                      <div className="font-medium text-slate-800">{item.name}</div>
                      {item.opcionesResumen ? (
                        <div className="mt-0.5 text-[10px] text-slate-500">{item.opcionesResumen}</div>
                      ) : null}
                    </td>
                    <td className="px-1 py-2 align-middle">
                      <input
                        type="text"
                        value={item.notas ?? ""}
                        onChange={(e) => onChangeLineNota(item.lineId, e.target.value)}
                        disabled={loading || isPedidoBloqueado || !cajaAbierta || isSentLine}
                        placeholder="ej. sin cebolla"
                        className="box-border w-full min-w-[84px] rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-800 placeholder:text-slate-400"
                      />
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 align-middle">
                      <div className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white/90 backdrop-blur-sm p-0.5 shadow-sm">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.lineId, -1)}
                          disabled={isPedidoBloqueado || actionBusy || !cajaAbierta}
                          className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-5 text-center font-semibold text-slate-800">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.lineId, 1)}
                          disabled={isPedidoBloqueado || actionBusy || !cajaAbierta}
                          className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 align-middle">
                      {formatCurrency(item.price, currencySymbol)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 align-middle font-semibold">
                      <div className="flex items-center justify-between gap-2">
                        <span>{formatCurrency(Number(item.price || 0) * Number(item.qty || 0), currencySymbol)}</span>
                        {isSentLine ? (
                          <button
                            type="button"
                            onClick={() => onRemoveLine(item.lineId)}
                            disabled={isPedidoBloqueado || actionBusy || !cajaAbierta}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100 disabled:opacity-40"
                            title="Autorización requerida (PIN)"
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRemoveLine(item.lineId)}
                            disabled={isPedidoBloqueado || actionBusy || !cajaAbierta}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-red-200 text-red-600 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {cart.length > 0 && (
        <>
          <div className="mt-2 ml-auto w-full max-w-[220px] space-y-1 text-xs text-slate-700">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal, currencySymbol)}</span>
            </div>
            <div className="flex justify-between">
              <span>Total</span>
              <span className="font-bold">{formatCurrency(subtotal, currencySymbol)}</span>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onCancelar}
              disabled={actionBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-red-500/20 transition-all duration-200 hover:bg-red-600 disabled:opacity-60"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void onImprimirCuenta()}
              disabled={actionBusy || saleProcessing || isPedidoBloqueado || !cajaAbierta}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-sky-500/20 transition-all duration-200 hover:bg-sky-600 disabled:opacity-60"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir cuenta
            </button>
            <button
              type="button"
              onClick={() => void onEnviarCocina()}
              disabled={actionBusy || saleProcessing || isPedidoBloqueado || !cajaAbierta}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-amber-500/20 transition-all duration-200 hover:bg-amber-600 disabled:opacity-60"
            >
              <ChefHat className="h-3.5 w-3.5" />
              Mandar orden
            </button>
            {isCajeroOrAdmin && (
              <button
                type="button"
                onClick={() => void onProcesarOrden()}
                disabled={actionBusy || saleProcessing || isPedidoBloqueado || !cajaAbierta}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-emerald-500/20 transition-all duration-200 hover:bg-emerald-700 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                Procesar orden
              </button>
            )}
            <button
              type="button"
              onClick={onGuardar}
              disabled={actionBusy || saleProcessing || isPedidoBloqueado || !cajaAbierta}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-violet-500/20 transition-all duration-200 hover:bg-violet-700 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              Guardar
            </button>
          </div>
        </>
      )}
    </article>
  );
}
