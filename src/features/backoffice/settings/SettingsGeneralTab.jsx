import { DollarSign, Pencil } from "lucide-react";
import { tipoCambioInputTextFromApi } from "../utils/currency.js";

export function SettingsGeneralTab({
  user,
  tipoCambioInput,
  setTipoCambioInput,
  saveTipoCambioDolar,
  filteredParametros,
  openConfigEditor,
  saving,
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
            <span className="text-sm font-bold uppercase">
              {user?.nombreUsuario?.[0] || user?.usuario?.[0] || "U"}
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              {user?.nombreUsuario || user?.usuario || "Usuario"}
            </h3>
            <p className="text-xs text-slate-500">{user?.rol || "Administrador"}</p>
          </div>
        </div>
      </article>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <DollarSign className="h-5 w-5" aria-hidden />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Tipo de cambio (dólar)</h3>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="tipo-cambio-usd"
              className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              1 USD = C$
            </label>
            <input
              id="tipo-cambio-usd"
              type="text"
              inputMode="decimal"
              value={tipoCambioInput}
              onChange={(e) => setTipoCambioInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder={tipoCambioInputTextFromApi(null)}
              autoComplete="off"
            />
          </div>
          <button
            type="button"
            onClick={() => void saveTipoCambioDolar()}
            disabled={saving}
            className="shrink-0 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 shadow-sm shadow-blue-500/10 transition-all duration-200 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            Guardar tipo de cambio
          </button>
        </div>
      </section>

      {filteredParametros.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-[11px] font-black uppercase tracking-widest text-slate-400">
            Parámetros del sistema
          </h3>
          <ul className="divide-y divide-slate-100">
            {filteredParametros.map((cfg, i) => {
              const clave = cfg?.clave ?? cfg?.Clave ?? `cfg-${i}`;
              const valor = cfg?.valor ?? cfg?.Valor ?? "";
              return (
                <li
                  key={String(clave)}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">{clave}</p>
                    <p className="truncate text-xs text-slate-500">{String(valor)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openConfigEditor(cfg)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
