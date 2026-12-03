import React, { useMemo } from "react";
import { Modal } from "../../../../components/ui/Modal.jsx";
import { formatCurrency } from "../../utils/currency.js";
import { computeArqueoPreview } from "../../utils/cashierArqueo.js";

function formatNumericInputDisplay(raw) {
  if (raw === "" || raw == null) return "";
  const str = String(raw).replace(/,/g, "");
  const [intPart, decPart] = str.split(".");
  const formattedInt = intPart ? Number(intPart).toLocaleString("en-US") : "0";
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

function sanitizeNumericInput(val) {
  const cleaned = String(val ?? "").replace(/,/g, "").replace(/[^\d.]/g, "");
  const dotIdx = cleaned.indexOf(".");
  if (dotIdx === -1) return cleaned;
  return `${cleaned.slice(0, dotIdx + 1)}${cleaned.slice(dotIdx + 1).replace(/\./g, "").slice(0, 2)}`;
}

export function CashierForms({
  showApertura,
  setShowApertura,
  montoInicial,
  setMontoInicial,
  handleAperturaCaja,
  showCierreForm,
  setShowCierreForm,
  cierreForm,
  setCierreForm,
  handleCerrarCaja,
  processing,
  currencySymbol,
  montoEsperadoEnCaja = 0,
}) {
  const arqueoPreview = useMemo(
    () => computeArqueoPreview(cierreForm?.montoReal, montoEsperadoEnCaja),
    [cierreForm?.montoReal, montoEsperadoEnCaja],
  );

  if (showApertura) {
    return (
      <Modal
        open
        onClose={() => !processing && setShowApertura(false)}
        title="Apertura de Caja"
        size="md"
      >
        <form onSubmit={handleAperturaCaja} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Monto Inicial ({currencySymbol})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={formatNumericInputDisplay(montoInicial)}
              onChange={(e) => setMontoInicial(sanitizeNumericInput(e.target.value))}
              placeholder="0.00"
              className="w-full bg-transparent text-3xl font-bold font-mono tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none"
              required
              autoFocus
            />
          </div>
          <p className="text-xs text-slate-500">
            Fondo base de efectivo en caja registradora para iniciar el turno y dar cambio.
          </p>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowApertura(false)}
              disabled={processing}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={processing}
              className="w-full rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 sm:w-auto cursor-pointer"
            >
              {processing ? "Abriendo..." : "Iniciar Operaciones"}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (showCierreForm) {
    return (
      <Modal
        open
        onClose={() => !processing && setShowCierreForm?.(false)}
        title="Cierre y Arqueo de Turno"
        size="lg"
      >
        <form onSubmit={handleCerrarCaja} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Efectivo Contado ({currencySymbol})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={formatNumericInputDisplay(cierreForm.montoReal)}
                onChange={(e) => setCierreForm((s) => ({ ...s, montoReal: sanitizeNumericInput(e.target.value) }))}
                placeholder="0.00"
                className="mt-1 w-full bg-transparent text-2xl font-bold font-mono tabular-nums text-slate-900 focus:outline-none placeholder:text-slate-300"
                required
                autoFocus
              />
            </div>
            <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Observaciones
              </label>
              <input
                value={cierreForm.observaciones}
                onChange={(e) => setCierreForm((s) => ({ ...s, observaciones: e.target.value }))}
                placeholder="Ej. Sencillo extra en caja"
                className="mt-1.5 w-full bg-transparent text-sm font-medium text-slate-800 focus:outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
            <p className="text-xs font-medium text-slate-500">
              Monto esperado según sistema:{" "}
              <span className="ml-1 font-bold tabular-nums text-slate-900">
                {formatCurrency(montoEsperadoEnCaja, currencySymbol)}
              </span>
            </p>
            {arqueoPreview === null ? (
              <p className="mt-1.5 text-xs text-slate-400">Ingresa un monto válido para ver la diferencia.</p>
            ) : arqueoPreview.kind === "empty" ? (
              <p className="mt-1.5 text-xs text-slate-400">
                Al escribir el efectivo contado verás si falta, sobra o cuadra respecto al esperado.
              </p>
            ) : arqueoPreview.kind === "cuadra" ? (
              <div className="mt-3 rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3 text-emerald-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">{arqueoPreview.label}</p>
                <p className="mt-0.5 text-sm font-semibold">{arqueoPreview.detail}</p>
              </div>
            ) : arqueoPreview.kind === "sobra" ? (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-950">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">{arqueoPreview.label}</p>
                <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-800">
                  +{formatCurrency(arqueoPreview.diff, currencySymbol)}
                </p>
                <p className="mt-0.5 text-xs text-emerald-700">{arqueoPreview.detail}</p>
              </div>
            ) : (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-rose-950">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">{arqueoPreview.label}</p>
                <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-800">
                  {formatCurrency(arqueoPreview.diff, currencySymbol)}
                </p>
                <p className="mt-0.5 text-xs text-rose-700">{arqueoPreview.detail}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setShowCierreForm?.(false)}
              disabled={processing}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={processing}
              className="w-full rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.98] disabled:opacity-50 sm:w-auto cursor-pointer"
            >
              {processing ? "Procesando..." : "Finalizar Turno de Caja"}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  return null;
}
