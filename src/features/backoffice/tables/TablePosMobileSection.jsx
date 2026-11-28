import { ChefHat, Lock, Minus, Plus, Printer, Save, Trash2, XCircle } from "lucide-react";
import { ListSkeleton } from "../components/Skeletons.jsx";
import { PosInlineOpcionesPanel } from "../components/PosInlineOpcionesPanel.jsx";
import { PosProductCatalogTile } from "../components/PosProductCatalogTile.jsx";
import { formatCurrency } from "../utils/currency.js";
import { parsePosBackendLineId } from "../utils/posPedido.js";

export function TablePosMobileSection({
  posMobileTab,
  setPosMobileTab,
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
  const actionButtons = (
    <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-slate-200 pt-2">
      <button type="button" onClick={openCancelPosPin} disabled={posActionBusy} className="inline-flex items-center justify-center gap-1 rounded-sm bg-red-500 px-2 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
        <XCircle className="h-3.5 w-3.5" />
        Cancelar
      </button>
      <button type="button" onClick={handleImprimirCuenta} disabled={posActionBusy || saleProcessing} className="inline-flex items-center justify-center gap-1 rounded-sm bg-sky-500 px-2 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
        <Printer className="h-3.5 w-3.5" />
        Imprimir cuenta
      </button>
      <button type="button" onClick={handleEnviarCocina} disabled={posActionBusy || saleProcessing} className="inline-flex items-center justify-center gap-1 rounded-sm bg-amber-500 px-2 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
        <ChefHat className="h-3.5 w-3.5" />
        Mandar orden
      </button>
      {isCajeroOrAdmin && (
        <button type="button" onClick={openProcesarVentaModal} disabled={posActionBusy || saleProcessing} className="inline-flex items-center justify-center gap-1 rounded-sm bg-emerald-600 px-2 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
          <Save className="h-3.5 w-3.5" />
          Procesar orden
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setPosMobileTab("products")}
          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
            posMobileTab === "products" ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700"
          }`}
        >
          Productos
        </button>
        <button
          type="button"
          onClick={() => setPosMobileTab("order")}
          className={`rounded-lg px-3 py-2 text-xs font-semibold ${
            posMobileTab === "order" ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700"
          }`}
        >
          Orden ({posCart.length})
        </button>
      </div>

      <div className="min-h-0 flex-1 lg:hidden">
        {posMobileTab === "products" ? (
          <article className="h-full rounded-md border border-slate-300 bg-white p-3">
            {posInlineOpcionesPick && posInlineOpcionesProduct ? (
              <PosInlineOpcionesPanel
                product={posInlineOpcionesProduct}
                grupoId={posInlineOpcionesPick.grupoId}
                opciones={posInlineOpcionesPick.opciones}
                onPickOpcion={pickPosInlineOpcion}
                onBack={onCloseInlineOpciones}
                currencySymbol={currencySymbol}
                disabled={posActionBusy || !cajaAbierta}
                gridClassName={`max-h-[55vh] ${posProductGridClass}`}
                tileClassName={posOpcionTileShell}
              />
            ) : (
              <>
                <input
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  placeholder="Búsqueda de productos"
                  className="mb-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
                {posLoading ? (
                  <ListSkeleton rows={4} />
                ) : (
                  <div className={`max-h-[55vh] ${posProductGridClass}`}>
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
        ) : (
          <article className="flex h-full min-h-[52vh] flex-col rounded-md border border-slate-300 bg-white p-3">
            {posActiveOrders.length > 1 && (
              <div className="mb-2 flex gap-1 overflow-x-auto">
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
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Orden</h3>
            <div className="min-h-0 flex-1 space-y-2 overflow-auto rounded-md border border-slate-200 p-2">
              {posLoading ? (
                <ListSkeleton rows={6} />
              ) : (
                <>
                  {posCart.length === 0 && (
                    <p className="py-8 text-center text-xs text-slate-500">Sin productos en la orden.</p>
                  )}
                  {posCart.map((item) => {
                    const isSentLine =
                      item.estado !== "Pending" &&
                      item.estado !== "Pendiente" &&
                      parsePosBackendLineId(item.lineId) !== null;
                    return (
                      <div key={item.lineId} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800">{item.name}</p>
                            {item.opcionesResumen ? (
                              <p className="mt-0.5 text-[10px] leading-snug text-slate-500">{item.opcionesResumen}</p>
                            ) : null}
                            <input
                              type="text"
                              value={item.notas ?? ""}
                              onChange={(e) => updateCartNotas(item.lineId, e.target.value)}
                              disabled={posActionBusy || isSentLine}
                              placeholder="Nota adicional"
                              className="mt-1.5 w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-800 placeholder:text-slate-400"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.lineId)}
                            disabled={posActionBusy}
                            className={
                              isSentLine
                                ? "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                                : "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-red-200 text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                            }
                            title={isSentLine ? "Autorización requerida (PIN)" : undefined}
                          >
                            {isSentLine ? <Lock className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                          <div className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white p-0.5">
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
                          <span>P/U: {formatCurrency(item.price, currencySymbol)}</span>
                          <span className="font-semibold text-slate-800">
                            {formatCurrency(item.price * item.qty, currencySymbol)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
            {posCart.length > 0 && (
              <>
                <div className="mt-2 space-y-1 text-xs text-slate-700">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(posSubtotal, currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total</span>
                    <span className="font-bold">{formatCurrency(posSubtotal, currencySymbol)}</span>
                  </div>
                </div>
                {actionButtons}
              </>
            )}
            {posCart.length === 0 && posOrderId ? actionButtons : null}
          </article>
        )}
      </div>

      {posCart.length > 0 && posMobileTab === "products" && (
        <div className="sticky bottom-0 z-10 mt-3 flex items-center justify-between rounded-xl border border-slate-300 bg-white px-3 py-2 shadow-sm lg:hidden">
          <div>
            <p className="text-[11px] text-slate-500">Total</p>
            <p className="text-sm font-bold text-slate-800">{formatCurrency(posSubtotal, currencySymbol)}</p>
          </div>
          <button
            type="button"
            onClick={() => setPosMobileTab("order")}
            className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
          >
            Ver orden ({posCart.length})
          </button>
        </div>
      )}
    </>
  );
}
