import { useEffect, useMemo, useState, useRef } from "react";
import { Loader2 } from "lucide-react";
import { DEFAULT_TIPO_CAMBIO_USD, formatCurrency } from "../utils/currency.js";

function PosProcesarVentaForm({
  onClose,
  mesaLabel,
  currencySymbol = "C$",
  lines = [],
  totalOrdenBackend,
  exchangeRate,
  busy = false,
  onGuardar,
}) {
  const [descuento, setDescuento] = useState("");
  const [tipoDescuento, setTipoDescuento] = useState("porcentaje");
  const [montoRecibidoOverride, setMontoRecibidoOverride] = useState(null);
  const [tipoPago, setTipoPago] = useState("Efectivo");
  const [moneda, setMoneda] = useState("C$");
  const [comentario, setComentario] = useState("");
  const montoInputRef = useRef(null);
  const tc = Number(exchangeRate) > 0 ? Number(exchangeRate) : DEFAULT_TIPO_CAMBIO_USD;
  const isUsd = moneda === "USD";

  const subtotalLineas = useMemo(
    () => lines.reduce((s, x) => s + Number(x.lineTotal ?? (x.price || 0) * (x.qty || 0)), 0),
    [lines]
  );

  const totalDesdeBackend =
    totalOrdenBackend != null && Number.isFinite(Number(totalOrdenBackend)) ? Number(totalOrdenBackend) : null;
  const baseAntesDescuento =
    totalDesdeBackend != null && totalDesdeBackend > 0 ? totalDesdeBackend : subtotalLineas;

  const descuentoValor = Math.max(0, Number(descuento) || 0);

  const descuentoNum = useMemo(() => {
    if (tipoDescuento === "porcentaje") {
      return baseAntesDescuento * (descuentoValor / 100);
    }
    return descuentoValor;
  }, [tipoDescuento, descuentoValor, baseAntesDescuento]);

  const totalAPagarCordobas = Math.max(0, baseAntesDescuento - descuentoNum);
  const totalAPagarMoneda = isUsd ? totalAPagarCordobas / tc : totalAPagarCordobas;
  const defaultMontoRecibido = String((isUsd ? Math.ceil(totalAPagarMoneda * 100 - 1e-9) / 100 : totalAPagarMoneda).toFixed(2));
  const montoRecibido = montoRecibidoOverride ?? defaultMontoRecibido;

  const recibidoNum = Number(montoRecibido) || 0;
  const recibidoCordobas = isUsd ? recibidoNum * tc : recibidoNum;
  const toleranciaCordobas = isUsd ? 0.02 * tc : 0.02;
  const efectivoInsuficiente = tipoPago === "Efectivo" && recibidoCordobas + toleranciaCordobas < totalAPagarCordobas;
  const vueltoCordobas = tipoPago === "Efectivo" ? Math.max(0, recibidoCordobas - totalAPagarCordobas) : 0;
  const vueltoMoneda = isUsd ? vueltoCordobas / tc : vueltoCordobas;

  const handleTipoPagoChange = (e) => {
    const next = e.target.value;
    setTipoPago(next);
    if (next !== "Efectivo") {
      setMontoRecibidoOverride(null);
    }
  };

  useEffect(() => {
    if (montoInputRef.current && tipoPago === "Efectivo") {
      const timer = setTimeout(() => {
        montoInputRef.current?.focus();
        montoInputRef.current?.select();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [tipoPago]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (efectivoInsuficiente) {
      return;
    }
    onGuardar?.({
      descuento: descuentoNum,
      subtotalLineas,
      totalAPagarCordobas,
      totalAPagarMoneda,
      montoRecibido: recibidoNum,
      montoRecibidoCordobas: recibidoCordobas,
      vueltoCordobas,
      vueltoMoneda,
      tipoCambioAplicado: tc,
      tipoPago,
      moneda,
      comentario: comentario.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Cerrar" onClick={onClose} disabled={busy} />
      <form
        onSubmit={handleSubmit}
        className="relative z-[201] flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl"
      >
        <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
          <h2 className="text-lg font-semibold text-slate-900">Procesar venta</h2>
          <p className="text-xs text-slate-500">{mesaLabel}</p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="px-2 py-2">Producto</th>
                  <th className="px-2 py-2">Cant.</th>
                  <th className="px-2 py-2 text-right">P.U</th>
                  <th className="px-2 py-2 text-right">P.T</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((row, i) => {
                  const pt = Number(row.lineTotal ?? (row.price || 0) * (row.qty || 0));
                  return (
                    <tr key={`${row.id}-${i}`} className="border-t border-slate-100">
                      <td className="px-2 py-1.5 text-slate-800">{row.name}</td>
                      <td className="px-2 py-1.5">{row.qty}</td>
                      <td className="px-2 py-1.5 text-right">{formatCurrency(row.price, currencySymbol)}</td>
                      <td className="px-2 py-1.5 text-right font-medium">{formatCurrency(pt, currencySymbol)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-3 space-y-1 text-right text-sm text-slate-700">
            <div className="flex justify-between gap-2">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotalLineas, currencySymbol)}</span>
            </div>
            <div className="flex flex-col gap-1 border-y border-slate-100 py-1.5 my-1 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Descuento aplicado</span>
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 select-none">
                    <button
                      type="button"
                      onClick={() => {
                        setDescuento("");
                        setTipoDescuento("porcentaje");
                      }}
                      className={`rounded px-2 py-0.5 text-[10px] font-bold transition duration-150 ${
                        tipoDescuento === "porcentaje"
                          ? "bg-amber-500 text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                      }`}
                      disabled={busy}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDescuento("");
                        setTipoDescuento("monto");
                      }}
                      className={`rounded px-2 py-0.5 text-[10px] font-bold transition duration-150 ${
                        tipoDescuento === "monto"
                          ? "bg-amber-500 text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                      }`}
                      disabled={busy}
                    >
                      {currencySymbol}
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max={tipoDescuento === "porcentaje" ? "100" : undefined}
                      step="any"
                      onWheel={(e) => e.target.blur()}
                      value={descuento}
                      onChange={(e) => setDescuento(e.target.value)}
                      placeholder="0"
                      className="w-24 rounded border border-slate-300 px-2 py-1 text-right text-xs font-semibold focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none"
                      disabled={busy}
                    />
                  </div>
                </div>
              </div>
              {tipoDescuento === "porcentaje" && descuentoValor > 0 && (
                <div className="text-[10px] text-slate-500 text-right">
                  Equivale a: <span className="font-semibold text-slate-700">{formatCurrency(descuentoNum, currencySymbol)}</span>
                </div>
              )}
            </div>
            {totalDesdeBackend != null && totalDesdeBackend > 0 && Math.abs(totalDesdeBackend - subtotalLineas) > 0.01 && (
              <p className="text-[11px] text-amber-700">Total en sistema: {formatCurrency(totalDesdeBackend, currencySymbol)} (líneas: {formatCurrency(subtotalLineas, currencySymbol)})</p>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-bold text-slate-900">
              <span>Total a pagar</span>
              <span>{formatCurrency(totalAPagarMoneda, isUsd ? "$" : currencySymbol)}</span>
            </div>
            {isUsd && (
              <p className="text-[11px] text-slate-500">
                Equivalente: {formatCurrency(totalAPagarCordobas, currencySymbol)} (TC: {tc.toFixed(2)})
              </p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">
              {tipoPago === "Efectivo" ? "Total efectivo (recibido)" : "Monto cobrado (= total)"}
              <input
                ref={montoInputRef}
                type="number"
                min="0"
                step="0.01"
                onWheel={(e) => e.target.blur()}
                value={montoRecibido}
                onChange={(e) => setMontoRecibidoOverride(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none"
                disabled={busy || tipoPago !== "Efectivo"}
              />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Vuelto
              <input
                readOnly
                value={vueltoCordobas.toFixed(2)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-sm text-slate-800"
              />
              {isUsd && <p className="mt-1 text-[11px] text-slate-500">Equivalente en USD: {vueltoMoneda.toFixed(2)}</p>}
            </label>
            <label className="text-xs font-medium text-slate-600">
              Método de pago
              <select value={tipoPago} onChange={handleTipoPagoChange} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" disabled={busy}>
                <option>Efectivo</option>
                <option>Tarjeta</option>
                <option>Transferencia</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Moneda
              <select
                value={moneda}
                onChange={(e) => {
                  setMoneda(e.target.value);
                  setMontoRecibidoOverride(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm"
                disabled={busy}
              >
                <option value="C$">Córdobas (C$)</option>
                <option value="USD">Dólares ($)</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2">
              Comentario
              <textarea
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                rows={2}
                className="mt-1 w-full resize-none rounded-lg border border-slate-300 px-2 py-2 text-sm"
                disabled={busy}
              />
            </label>
          </div>

          {tipoPago !== "Efectivo" && (
            <div className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800">
              Método seleccionado: <span className="uppercase font-extrabold">{tipoPago}</span> — Este monto se registrará como pago electrónico (no suma al efectivo en gaveta).
            </div>
          )}

          {efectivoInsuficiente && (
            <p className="mt-2 text-xs font-medium text-red-600">El efectivo recibido debe ser mayor o igual al total a pagar.</p>
          )}
        </div>

        <div className="flex gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-xl border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy || efectivoInsuficiente}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white disabled:opacity-50 transition-colors ${
              tipoPago === "Efectivo"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : tipoPago === "Tarjeta"
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-violet-600 hover:bg-violet-700"
            }`}
          >
            {busy ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : null}
            {busy ? "Cobrando…" : `Cobrar · ${tipoPago.toUpperCase()}`}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Modal "Procesar venta": totales, efectivo recibido / vuelto, u otros métodos al total exacto.
 * No hay pago mixto en UI: Tarjeta/Transferencia fijan el monto al total (igual que antes con la opción Mixto retirada).
 */
export function PosProcesarVentaModal({
  open,
  sessionKey = "sale",
  onClose,
  mesaLabel,
  currencySymbol = "C$",
  lines = [],
  totalOrdenBackend,
  exchangeRate,
  busy = false,
  onGuardar,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && open && !busy) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <PosProcesarVentaForm
      key={sessionKey}
      onClose={onClose}
      mesaLabel={mesaLabel}
      currencySymbol={currencySymbol}
      lines={lines}
      totalOrdenBackend={totalOrdenBackend}
      exchangeRate={exchangeRate}
      busy={busy}
      onGuardar={onGuardar}
    />
  );
}
