import { BackofficeDialog } from "../components/BackofficeDialog.jsx";
import { formatCurrency } from "../utils/currency.js";

export function TableMoveOrderModal({
  open,
  posTable,
  posCart,
  posSubtotal,
  posActionBusy,
  currencySymbol,
  moveOrderCandidates,
  moveOrderSearch,
  setMoveOrderSearch,
  moveOrderSelectedZone,
  setMoveOrderSelectedZone,
  moveOrderTargetId,
  setMoveOrderTargetId,
  onClose,
  onConfirm,
}) {
  if (!open || !posTable) return null;

  const moveOrderZones = ["", ...new Set(moveOrderCandidates.map((t) => t.zone).filter(Boolean))];
  const filteredCandidates = moveOrderCandidates.filter((t) => {
    const matchesSearch =
      !moveOrderSearch ||
      t.displayId.toLowerCase().includes(moveOrderSearch.toLowerCase()) ||
      (t.zone || "").toLowerCase().includes(moveOrderSearch.toLowerCase());
    const matchesZone = !moveOrderSelectedZone || t.zone === moveOrderSelectedZone;
    return matchesSearch && matchesZone;
  });

  return (
    <BackofficeDialog
      maxWidthClass="max-w-4xl"
      onBackdropClick={posActionBusy ? undefined : onClose}
    >
      <form onSubmit={onConfirm} className="w-full min-w-0 p-0 overflow-hidden">
        <div className="flex flex-col md:flex-row md:min-h-[500px]">
          <div className="md:w-2/5 bg-slate-50 text-slate-700 p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-200">
            <div className="flex flex-col gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-violet-600 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-100">
                  Ticket Activo
                </span>
                <h4 className="text-lg font-extrabold text-slate-850 mt-3 truncate">
                  {posTable.displayId}
                </h4>
              </div>

              <div className="mt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Productos a Trasladar
                </p>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {posCart.length === 0 ? (
                    <p className="text-xs text-slate-450 italic py-4">
                      Sin productos en la orden activa.
                    </p>
                  ) : (
                    posCart.map((item) => (
                      <div
                        key={item.lineId}
                        className="flex justify-between items-start text-xs py-1.5 border-b border-slate-200/60 last:border-0"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-slate-700 truncate">{item.name}</p>
                          {item.opcionesResumen && (
                            <p className="text-[9px] text-slate-500 truncate leading-snug">
                              {item.opcionesResumen}
                            </p>
                          )}
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {item.qty} x {formatCurrency(item.price, currencySymbol)}
                          </p>
                        </div>
                        <span className="font-bold text-violet-600 shrink-0">
                          {formatCurrency(item.price * item.qty, currencySymbol)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 mt-4 md:mt-0">
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Subtotal</span>
                <span className="text-xl font-black text-violet-600">
                  {formatCurrency(posSubtotal, currencySymbol)}
                </span>
              </div>
            </div>
          </div>

          <div className="md:w-3/5 bg-white p-6 flex flex-col justify-between">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-800">Seleccionar Mesa Destino</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Elige una de las mesas libres en el catálogo.
                </p>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="Buscar mesa por nombre o zona..."
                  value={moveOrderSearch}
                  onChange={(e) => setMoveOrderSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500 transition bg-slate-50/50 hover:bg-slate-50"
                />
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </span>
              </div>

              <div className="flex flex-wrap gap-1 border-b border-slate-100 pb-2">
                {moveOrderZones.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setMoveOrderSelectedZone(z)}
                    className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      moveOrderSelectedZone === z
                        ? "bg-violet-600 text-white shadow-sm shadow-violet-100"
                        : "bg-slate-50 text-slate-650 hover:bg-slate-100 hover:text-slate-800"
                    }`}
                  >
                    {z || "TODAS"}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/30 p-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {filteredCandidates.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-xs text-slate-400 italic">
                      Ninguna mesa libre coincide con los filtros.
                    </div>
                  ) : (
                    filteredCandidates.map((t) => {
                      const isSelected = String(t.id) === moveOrderTargetId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setMoveOrderTargetId(String(t.id))}
                          className={`relative flex flex-col justify-between rounded-xl border p-3 text-left transition duration-200 ease-in-out cursor-pointer ${
                            isSelected
                              ? "border-violet-600 bg-violet-50/70 shadow-sm shadow-violet-100"
                              : "border-slate-200/80 bg-white hover:border-slate-350 hover:bg-slate-50/80 hover:shadow-sm"
                          }`}
                        >
                          <div>
                            <span
                              className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                                isSelected ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {t.zone}
                            </span>
                            <h5 className={`text-xs font-bold mt-2 ${isSelected ? "text-violet-950" : "text-slate-800"}`}>
                              {t.displayId}
                            </h5>
                          </div>
                          <span className="text-[10px] text-slate-400 mt-2 block font-medium">
                            Capacidad: {t.capacity} pers.
                          </span>
                          {isSelected && (
                            <span className="absolute top-3 right-3 flex h-4 w-4 items-center justify-center rounded-full bg-violet-600 text-white">
                              <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 6 9 17l-5-5" />
                              </svg>
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-4 border-t border-slate-100 mt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={posActionBusy}
                className="w-full rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-650 hover:bg-slate-50 transition active:scale-95 sm:w-auto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={posActionBusy || !moveOrderTargetId}
                className="w-full rounded-xl bg-violet-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-violet-700 shadow-md shadow-violet-100 transition active:scale-95 disabled:opacity-50 sm:w-auto"
              >
                {posActionBusy ? "Trasladando..." : "Confirmar traslado"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </BackofficeDialog>
  );
}
