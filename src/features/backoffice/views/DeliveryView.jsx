import { ArrowLeft } from "lucide-react";
import { PosProductOpcionesModal } from "../components/PosProductOpcionesModal.jsx";
import { PosProcesarVentaModal } from "../components/PosProcesarVentaModal.jsx";
import { PosActionLoadingOverlay } from "../components/PosActionLoadingOverlay.jsx";
import { CancelPedidoPinModal } from "../components/CancelPedidoPinModal.jsx";
import { OrderDetailPanel } from "../components/orders/OrderDetailPanel.jsx";
import { DeliveryListSection } from "../delivery/DeliveryListSection.jsx";
import { DeliveryCartPanel } from "../delivery/DeliveryCartPanel.jsx";
import { DeliveryProductPicker } from "../delivery/DeliveryProductPicker.jsx";
import { DeliveryCustomerModal } from "../delivery/DeliveryCustomerModal.jsx";
import { useDeliveryView } from "../delivery/useDeliveryView.js";

const DELIVERY_PRODUCT_GRID_CLASS =
  "grid auto-rows-min grid-cols-2 gap-2 overflow-auto content-start items-stretch sm:grid-cols-3";
const DELIVERY_OPCION_TILE_SHELL =
  "flex min-h-[96px] w-full flex-col justify-end gap-0.5 rounded-lg border border-slate-200/90 bg-gradient-to-b from-slate-200 to-slate-500 px-2.5 py-2.5 text-left text-[10px] font-bold leading-tight text-white shadow sm:min-h-[104px] [text-shadow:0_0_6px_rgba(255,255,255,0.35),0_1px_2px_rgba(0,0,0,0.08),0_0_1px_rgba(255,255,255,0.4)]";

export function DeliveryView({ currencySymbol = "C$", exchangeRate }) {
  const d = useDeliveryView({ currencySymbol, exchangeRate });

  const deliveryBusyOverlay = (
    <PosActionLoadingOverlay
      open={Boolean(d.actionBusy || d.saleProcessing)}
      saleProcessing={d.saleProcessing}
      detailMessage={d.deliveryBusyMessage}
    />
  );

  if (d.showDetail && d.detailOrder) {
    return (
      <>
        {deliveryBusyOverlay}
        <OrderDetailPanel
          detailOrder={d.detailOrder}
          isAdmin={d.isAdmin}
          busyAction={d.actionBusy}
          currencySymbol={currencySymbol}
          onBack={() => {
            d.setShowDetail(false);
            d.setDetailOrder(null);
          }}
          onPrint={() => void d.printDeliveryFromDetail(d.detailOrder)}
        />
      </>
    );
  }

  if (!d.openBuilder) {
    return (
      <>
        {deliveryBusyOverlay}
        <DeliveryListSection
          cajaAbierta={d.cajaAbierta}
          listSearch={d.listSearch}
          setListSearch={d.setListSearch}
          actionBusy={d.actionBusy}
          listLoading={d.listLoading}
          listRows={d.listRows}
          currencySymbol={currencySymbol}
          isCajeroOrAdmin={d.isCajeroOrAdmin}
          onNewDelivery={d.openNewDelivery}
          onViewSaved={d.viewSavedDelivery}
          onEditSaved={d.editSavedDelivery}
          onSendWhatsapp={d.sendDeliveryWhatsapp}
          onOpenCancelPin={d.openCancelDeliveryPin}
          cancelDeliveryPin={d.cancelDeliveryPin}
          onCloseCancelPin={() => !d.actionBusy && d.setCancelDeliveryPin({ open: false, row: null })}
          onConfirmCancelPin={d.executeDeliveryCancelConPin}
        />
      </>
    );
  }

  return (
    <>
      {deliveryBusyOverlay}
      <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-3 shadow-sm lg:h-[calc(100vh-10.5rem)]">
        {!d.cajaAbierta && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900" role="status">
            <strong className="font-semibold">Caja cerrada.</strong> No podés agregar productos ni guardar. Abrí caja (menú
            Caja) o volvé al listado.
          </div>
        )}

        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-800">
                DELIVERY | {d.deliveryCodigo || "Pedido"}
                {d.customer?.nombre && (
                  <span className="text-slate-500 font-normal text-xs sm:text-sm"> — Cliente: {d.customer.nombre}</span>
                )}
              </h2>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                  d.cajaAbierta ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                }`}
              >
                Caja {d.cajaAbierta ? "abierta" : "cerrada"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">Seleccioná productos para este pedido.</p>
            {d.pedidoEstado ? <p className="mt-0.5 text-[11px] font-medium text-slate-600">Estado: {d.pedidoEstado}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => d.setCustomerModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Cliente
            </button>
            <button
              type="button"
              onClick={d.closeDeliveryBuilderToList}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm px-3 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-white hover:shadow-md transition-all duration-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a delivery
            </button>
          </div>
        </div>

        <div className="mb-3 overflow-x-auto rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm p-2 shadow-sm">
          <div className="flex w-max min-w-full gap-2">
            <button
              type="button"
              onClick={() => d.setCategory("")}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-[11px] font-bold transition-all duration-200 ${
                !d.category ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              TODOS
            </button>
            {d.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => d.setCategory(String(c.id))}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-[11px] font-bold transition-all duration-200 ${
                  String(d.category) === String(c.id)
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {(c.nombre || c.descripcion || "Categoria").toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 grid grid-cols-1 gap-3 lg:grid-cols-[1.45fr_1fr]">
          <DeliveryCartPanel
            loading={d.loading}
            cart={d.cart}
            subtotal={d.subtotal}
            currencySymbol={currencySymbol}
            isPedidoBloqueado={d.isPedidoBloqueado}
            cajaAbierta={d.cajaAbierta}
            actionBusy={d.actionBusy}
            saleProcessing={d.saleProcessing}
            isCajeroOrAdmin={d.isCajeroOrAdmin}
            onChangeLineNota={d.changeLineNota}
            onUpdateQty={d.updateQty}
            onRemoveLine={d.removeCartLine}
            onCancelar={d.handleCancelar}
            onImprimirCuenta={d.handleImprimirCuenta}
            onEnviarCocina={d.handleEnviarCocina}
            onProcesarOrden={d.handleProcesarOrden}
            onGuardar={d.handleGuardar}
          />

          <DeliveryProductPicker
            search={d.search}
            setSearch={d.setSearch}
            isPedidoBloqueado={d.isPedidoBloqueado}
            cajaAbierta={d.cajaAbierta}
            loading={d.loading}
            filteredProducts={d.filteredProducts}
            inlineOpcionesPick={d.deliveryInlineOpcionesPick}
            inlineOpcionesProduct={d.deliveryInlineOpcionesProduct}
            onPickInlineOpcion={d.pickDeliveryInlineOpcion}
            onCloseInlineOpciones={() => d.setDeliveryInlineOpcionesProduct(null)}
            onAddProduct={d.addToCart}
            currencySymbol={currencySymbol}
            productGridClass={DELIVERY_PRODUCT_GRID_CLASS}
            opcionTileShell={DELIVERY_OPCION_TILE_SHELL}
          />
        </div>

        <PosProcesarVentaModal
          open={d.saleModalOpen}
          sessionKey={d.deliveryPedidoId ?? "sale"}
          onClose={() => !d.saleProcessing && d.setSaleModalOpen(false)}
          mesaLabel={`DELIVERY | ${d.deliveryCodigo || "Pedido"}`}
          currencySymbol={currencySymbol}
          lines={d.saleModalLines}
          totalOrdenBackend={d.saleBackendTotal}
          exchangeRate={d.tc}
          busy={d.saleProcessing}
          onGuardar={d.handleGuardarVenta}
        />

        <PosProductOpcionesModal
          open={d.deliveryOpcionesModal.open}
          product={d.deliveryOpcionesModal.product}
          currencySymbol={currencySymbol}
          onClose={() => d.setDeliveryOpcionesModal({ open: false, product: null })}
          onConfirm={(opcionesSeleccionadas) => {
            const p = d.deliveryOpcionesModal.product;
            d.setDeliveryOpcionesModal({ open: false, product: null });
            if (p) d.addCartLine(p, opcionesSeleccionadas);
          }}
        />

        <DeliveryCustomerModal
          open={d.customerModalOpen}
          customer={d.customer}
          setCustomer={d.setCustomer}
          clientSearchQuery={d.clientSearchQuery}
          setClientSearchQuery={d.setClientSearchQuery}
          clientSuggestions={d.clientSuggestions}
          isPedidoBloqueado={d.isPedidoBloqueado}
          onClose={() => {
            d.setCustomerModalOpen(false);
            d.setClientSearchQuery("");
          }}
          onSelectClient={d.handleSelectCachedClient}
          onSaveCustomer={d.handleSaveCustomerModal}
        />

        {d.posCancelItemPinOpen && (
          <CancelPedidoPinModal
            open
            onClose={() => !d.actionBusy && d.setPosCancelItemPinOpen(false)}
            loading={d.actionBusy}
            title="Cancelar producto"
            message="Ingresá el PIN de autorización para eliminar el producto de esta orden."
            onConfirm={d.confirmCancelItemWithPin}
          />
        )}
      </section>
    </>
  );
}
