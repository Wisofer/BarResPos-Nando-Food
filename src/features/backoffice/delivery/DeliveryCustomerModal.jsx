import { Search } from "lucide-react";
import { BackofficeDialog } from "../components/BackofficeDialog.jsx";

export function DeliveryCustomerModal({
  open,
  customer,
  setCustomer,
  isPedidoBloqueado,
  clientSearchQuery,
  setClientSearchQuery,
  clientSuggestions,
  onSelectSuggestion,
  onSaveCustomer,
  onClose,
}) {
  if (!open) return null;

  return (
    <BackofficeDialog maxWidthClass="max-w-md" onBackdropClick={onClose}>
      <div className="w-full min-w-0">
        <h3 className="text-lg font-semibold text-slate-800">Cliente delivery</h3>

        <div className="mt-3 border-b border-slate-100 pb-3 mb-3">
          <label className="block text-xs font-semibold text-slate-500 mb-1">
            ¿Cliente Recurrente? Buscar por Teléfono o Nombre
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              value={clientSearchQuery}
              onChange={(e) => setClientSearchQuery(e.target.value)}
              placeholder="Ingresá nombre o teléfono para buscar..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none shadow-sm transition-all"
            />
            {clientSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                {clientSuggestions.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectSuggestion(c)}
                    className="flex w-full flex-col px-4 py-2 text-left hover:bg-slate-50 border-b border-slate-50 last:border-0"
                  >
                    <span className="text-sm font-semibold text-slate-800">{c.nombre}</span>
                    <span className="text-xs text-slate-500">
                      {c.telefono} · {c.direccion || "Sin dirección"}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {clientSearchQuery.trim() && clientSuggestions.length === 0 && (
              <div className="absolute left-0 right-0 z-50 mt-1 rounded-lg border border-slate-200 bg-white p-3 text-center text-xs text-slate-400 shadow-lg">
                Sin resultados. Ingresá los datos abajo para registrarlo.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <input
            value={customer.nombre}
            onChange={(e) => setCustomer((prev) => ({ ...prev, nombre: e.target.value }))}
            placeholder="Nombre cliente"
            disabled={isPedidoBloqueado}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none shadow-sm transition-all"
          />
          <input
            value={customer.telefono}
            onChange={(e) => setCustomer((prev) => ({ ...prev, telefono: e.target.value }))}
            placeholder="Teléfono"
            disabled={isPedidoBloqueado}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none shadow-sm transition-all"
          />
          <input
            value={customer.direccion}
            onChange={(e) => setCustomer((prev) => ({ ...prev, direccion: e.target.value }))}
            placeholder="Dirección / referencia"
            disabled={isPedidoBloqueado}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none shadow-sm transition-all"
          />
          <label className="block text-xs font-medium text-slate-600">
            Observaciones del pedido
            <textarea
              value={customer.observaciones}
              onChange={(e) => setCustomer((prev) => ({ ...prev, observaciones: e.target.value }))}
              rows={2}
              disabled={isPedidoBloqueado}
              placeholder="Ej. tocar timbre"
              className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none shadow-sm transition-all"
            />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm px-3 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-white hover:shadow-md transition-all duration-200"
          >
            Cerrar
          </button>
          <button
            type="button"
            onClick={onSaveCustomer}
            className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Guardar cliente
          </button>
        </div>
      </div>
    </BackofficeDialog>
  );
}
