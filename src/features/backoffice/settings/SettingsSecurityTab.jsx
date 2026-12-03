import { Eye, EyeOff, KeyRound } from "lucide-react";

export function SettingsSecurityTab({
  pinCancelacionInput,
  setPinCancelacionInput,
  showPinCancelacion,
  setShowPinCancelacion,
  savePinCancelacion,
  saving,
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <KeyRound className="h-5 w-5" aria-hidden />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Código de devolución/cancelación</h3>
        </div>
        <p className="mb-4 text-xs text-slate-500">
          Usado al cancelar pedidos desde el listado, el POS (mesas) y delivery.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="pin-cancelacion-venta"
              className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              PIN / código de confirmación
            </label>
            <div className="relative">
              <input
                id="pin-cancelacion-venta"
                type={showPinCancelacion ? "text" : "password"}
                autoComplete="new-password"
                value={pinCancelacionInput}
                onChange={(e) => setPinCancelacionInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-11 text-sm font-semibold tabular-nums text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Ingresa código"
              />
              <button
                type="button"
                onClick={() => setShowPinCancelacion((s) => !s)}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label={showPinCancelacion ? "Ocultar código" : "Ver código"}
                title={showPinCancelacion ? "Ocultar" : "Ver"}
              >
                {showPinCancelacion ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void savePinCancelacion()}
            disabled={saving}
            className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-sm shadow-indigo-500/10 transition-all duration-200 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            Guardar código
          </button>
        </div>
      </section>
    </div>
  );
}
