import { X } from "lucide-react";

export function CostosPinModal({
  open,
  hasCustomCostosPin,
  newPinInput,
  setNewPinInput,
  confirmPinInput,
  setConfirmPinInput,
  savingPin,
  onClose,
  onSubmit,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-extrabold text-slate-800">PIN Exclusivo de Costos</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {hasCustomCostosPin
                ? "Actualmente tienes un PIN exclusivo configurado."
                : "Actualmente usa el PIN global de pedidos. Define uno propio si deseas mayor privacidad."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nuevo PIN (mín. 4 dígitos)
            </label>
            <input
              type="password"
              inputMode="numeric"
              required
              autoFocus
              value={newPinInput}
              onChange={(e) => setNewPinInput(e.target.value)}
              placeholder="Ej. 2580"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold tracking-widest text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Confirmar Nuevo PIN</label>
            <input
              type="password"
              inputMode="numeric"
              required
              value={confirmPinInput}
              onChange={(e) => setConfirmPinInput(e.target.value)}
              placeholder="Repite el PIN"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold tracking-widest text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingPin}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
            >
              {savingPin ? "Guardando…" : "Guardar PIN"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
