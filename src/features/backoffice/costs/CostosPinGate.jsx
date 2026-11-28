import { Lock, ShieldCheck } from "lucide-react";
import { BackofficePageShell } from "../components/Skeletons.jsx";

export function CostosPinGate({
  hasCustomCostosPin,
  configuredPin,
  pinInput,
  setPinInput,
  pinError,
  setPinError,
  onSubmit,
}) {
  return (
    <BackofficePageShell maxWidth="full" className="min-w-0 py-10">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-lg text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
          <Lock size={26} />
        </div>
        <h2 className="text-lg font-extrabold text-slate-800">
          Acceso Protegido — Costos y Recetas
        </h2>
        <p className="mt-1.5 text-xs text-slate-500">
          Este módulo contiene nómina, gastos del local y utilidades netas. Ingresa tu PIN de seguridad para continuar.
        </p>

        <form onSubmit={onSubmit} className="mt-5 space-y-3 text-left">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              {hasCustomCostosPin ? "PIN exclusivo de Costos" : "PIN de seguridad del Administrador"}
            </label>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                if (pinError) setPinError("");
              }}
              placeholder="••••"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white px-4 py-2.5 text-center text-lg font-black tracking-[0.35em] text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          {pinError && (
            <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 text-center">
              {pinError}
            </p>
          )}

          <button
            type="submit"
            disabled={configuredPin === null}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 py-2.5 px-4 text-xs font-bold text-white shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <ShieldCheck size={16} />
            {configuredPin === null ? "Cargando seguridad…" : "Desbloquear Módulo"}
          </button>
        </form>
      </div>
    </BackofficePageShell>
  );
}
