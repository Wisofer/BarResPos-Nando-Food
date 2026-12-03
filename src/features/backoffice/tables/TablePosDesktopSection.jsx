import { ChefHat, Lock, Minus, Plus, Printer, Save, Trash2, XCircle } from "lucide-react";
import { ListSkeleton } from "../components/Skeletons.jsx";
import { PosInlineOpcionesPanel } from "../components/PosInlineOpcionesPanel.jsx";
import { PosProductCatalogTile } from "../components/PosProductCatalogTile.jsx";
import { formatCurrency } from "../utils/currency.js";
import { parsePosBackendLineId } from "../utils/posPedido.js";

export function TablePosDesktopSection({
  posCart,
  posOrderId,
  posActiveOrders,
  switchPosOrder,
  posLoading,
  posActionBusy,
  saleProcessing,
  cajaAbierta,
  isCajeroOrAdmin,
  currencySymbol,
  posSubtotal,
  posSearch,
  setPosSearch,
  filteredPosProducts,
  posProductGridClass,
  posOpcionTileShell,
  posInlineOpcionesPick,
  posInlineOpcionesProduct,
  pickPosInlineOpcion,
  onCloseInlineOpciones,
  addProductToCart,
  updateCartNotas,
  updateCartQty,
  removeFromCart,
  openCancelPosPin,
  handleImprimirCuenta,
  handleEnviarCocina,
  openProcesarVentaModal,
}) {
  return (
    <div className="hidden min-h-0 flex-1 grid-cols-1 gap-3 lg:grid lg:grid-cols-[1.45fr_1fr]">
      <article className="flex min-h-0 h-full flex-col rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-sm p-4 shadow-lg shadow-slate-200/50">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Orden</h3>
          {posActiveOrders.length > 1 && (
            <div className="flex gap-1 overflow-x-auto">
              {posActiveOrders.map((ord, idx) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => switchPosOrder(ord.id)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold transition-all ${
                    ord.id === posOrderId
                      ? "bg-orange-500 text-white shadow"
                      : "border border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100"
                  }`}
                >
                  Cuenta {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-100">
          {posLoading ? (
            <ListSkeleton rows={7} />
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Producto</th>
                  <th className="w-[min(28vw,9rem)] px-2 py-2 font-semibold">Nota</th>
                  <th className="px-3 py-2 font-semibold">CNT</th>
                  <th className="px-3 py-2 font-semibold">P/U</th>
                  <th className="px-3 py-2 font-semibold">PT</th>
                </tr>
              </thead>
              <tbody>
                {posCart.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-6 text-center text-slate-500">
                      Sin productos en la orden.
                    </td>
                  </tr>
                )}
                {posCart.map((item) => {
                  const isSentLine =
                    item.estado !== "Pending" &&
                    item.estado !== "Pendiente" &&
                    parsePosBackendLineId(item.lineId) !== null;
                  return (
                    <tr key={item.lineId} className="border-t border-slate-100">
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
                          onChange={(e) => updateCartNotas(item.lineId, e.target.value)}
                          disabled={posActionBusy || isSentLine}
                          placeholder="Nota adicional"
                          className="box-border w-full min-w-[84px] rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-800 placeholder:text-slate-400"
                        />
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 align-middle">
                        <div className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.lineId, -1)}
                            disabled={posActionBusy}
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-5 text-center font-semibold text-slate-800">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.lineId, 1)}
                            disabled={posActionBusy}
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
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
                          <span>{formatCurrency(item.price * item.qty, currencySymbol)}</span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.lineId)}
                            disabled={posActionBusy}
                            className={
                              isSentLine
                                ? "inline-flex h-6 w-6 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                                : "inline-flex h-6 w-6 items-center justify-center rounded-md border border-red-200 text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                            }
                            title={isSentLine ? "Autorización requerida (PIN)" : undefined}
                          >
                            {isSentLine ? <Lock className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {posCart.length > 0 && (
          <div className="mt-2 ml-auto w-full max-w-[220px] space-y-1 text-xs text-slate-700">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(posSubtotal, currencySymbol)}</span>
            </div>
            <div className="flex justify-between">
              <span>Total</span>
              <span className="font-bold">{formatCurrency(posSubtotal, currencySymbol)}</span>
            </div>
          </div>
        )}

        {(posCart.length > 0 || posOrderId) && (
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={openCancelPosPin} disabled={posActionBusy} className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-red-500/20 transition-all duration-200 hover:bg-red-600 disabled:opacity-60">
              <XCircle className="h-3.5 w-3.5" />
              Cancelar
            </button>
            <button type="button" onClick={handleImprimirCuenta} disabled={posActionBusy || saleProcessing} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-sky-500/20 transition-all duration-200 hover:bg-sky-600 disabled:opacity-60">
              <Printer className="h-3.5 w-3.5" />
              Imprimir cuenta
            </button>
            <button type="button" onClick={handleEnviarCocina} disabled={posActionBusy || saleProcessing} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-amber-500/20 transition-all duration-200 hover:bg-amber-600 disabled:opacity-60">
              <ChefHat className="h-3.5 w-3.5" />
              Mandar orden
            </button>
            {isCajeroOrAdmin && (
              <button type="button" onClick={openProcesarVentaModal} disabled={posActionBusy || saleProcessing} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white shadow-md shadow-emerald-500/20 transition-all duration-200 hover:bg-emerald-700 disabled:opacity-60">
                <Save className="h-3.5 w-3.5" />
                Procesar orden
              </button>
            )}
          </div>
        )}
      </article>

      <article className="flex min-h-[340px] flex-col rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-sm p-4 shadow-lg shadow-slate-200/50 lg:min-h-0 lg:h-full">
        {posInlineOpcionesPick && posInlineOpcionesProduct ? (
          <PosInlineOpcionesPanel
            product={posInlineOpcionesProduct}
            grupoId={posInlineOpcionesPick.grupoId}
            opciones={posInlineOpcionesPick.opciones}
            onPickOpcion={pickPosInlineOpcion}
            onBack={onCloseInlineOpciones}
            currencySymbol={currencySymbol}
            disabled={posActionBusy || !cajaAbierta}
            gridClassName={`max-h-[420px] ${posProductGridClass} lg:flex-1 lg:min-h-0 lg:max-h-full`}
            tileClassName={posOpcionTileShell}
          />
        ) : (
          <>
            <input
              value={posSearch}
              onChange={(e) => setPosSearch(e.target.value)}
              placeholder="Búsqueda de productos"
              className="mb-3 shrink-0 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10 transition-all"
            />
            {posLoading ? (
              <ListSkeleton rows={4} />
            ) : (
              <div className={`max-h-[420px] ${posProductGridClass} lg:flex-1 lg:min-h-0 lg:max-h-full`}>
                {filteredPosProducts.map((p) => (
                  <PosProductCatalogTile
                    key={p.id}
                    product={p}
                    onClick={() => addProductToCart(p)}
                    disabled={posActionBusy || !cajaAbierta}
                  />
                ))}
                {filteredPosProducts.length === 0 && (
                  <p className="col-span-2 py-8 text-center text-xs text-slate-500">Sin productos para mostrar.</p>
                )}
              </div>
            )}
          </>
        )}
      </article>
    </div>
  );
}
