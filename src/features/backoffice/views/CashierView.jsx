import React, { useState, useCallback } from "react";
import { History, Wallet } from "lucide-react";
import { BackofficePageShell, CashierSkeleton } from "../components/Skeletons.jsx";
import { useCashier } from "../hooks/useCashier.js";
import { CashierPendingOrders } from "../components/cashier/CashierPendingOrders.jsx";
import { CashierStatusCards } from "../components/cashier/CashierStatusCards.jsx";
import { CashierForms } from "../components/cashier/CashierForms.jsx";
import { CashierSummary } from "../components/cashier/CashierSummary.jsx";
import { CashierHistory } from "../components/cashier/CashierHistory.jsx";
import { backofficeApi } from "../services/backofficeApi.js";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";

export function CashierView({ currencySymbol = "C$" }) {
  const snackbar = useSnackbar();
  const [exportingExcel, setExportingExcel] = useState(false);
  const [activeTab, setActiveTab] = useState("turno");
  const {
    estado,
    preview,
    ordenesPendientes,
    historial,
    historialPage,
    historialTotalPages,
    cierreDetalle,
    clearCierreDetalle,
    error,
    processing,
    loading,
    setShowApertura,
    showApertura,
    setShowHistorial,
    showCierreForm,
    setShowCierreForm,
    montoInicial,
    setMontoInicial,
    cierreForm,
    setCierreForm,
    loadAll,
    handleAperturaCaja,
    handleCerrarCaja,
    loadDetalleCierre,
  } = useCashier(currencySymbol);

  const handleExportExcel = useCallback(async () => {
    setExportingExcel(true);
    try {
      await backofficeApi.exportarCajaHistorialExcel();
      snackbar.success("Excel descargado.");
    } catch (e) {
      snackbar.error(e?.message || "No se pudo exportar. Verificá con el administrador la ruta de export en el API.");
    } finally {
      setExportingExcel(false);
    }
  }, [snackbar]);

  if (loading) return <CashierSkeleton />;

  const totalEfectivo =
    preview?.totales?.totalEfectivo ??
    preview?.totales?.efectivo ??
    preview?.totalEfectivo ??
    preview?.efectivo ??
    0;
  const totalTarjeta =
    preview?.totales?.totalTarjeta ?? preview?.totales?.tarjeta ?? preview?.totalTarjeta ?? preview?.tarjeta ?? 0;
  const totalTransferencia =
    preview?.totales?.totalTransferencia ?? preview?.totales?.transferencia ?? preview?.totalTransferencia ?? preview?.transferencia ?? 0;
  const totalVentas = preview?.totales?.totalVentasNetas ?? preview?.totales?.TotalVentasNetas ?? preview?.totalGeneral ?? 0;
  const totalOrdenes = preview?.totales?.totalOrdenesPagadas ?? preview?.totales?.totalOrdenes ?? preview?.totalOrdenes ?? 0;
  const montoInicialActual = preview?.cierre?.montoInicial ?? estado?.caja?.montoInicial ?? 0;
  const montoEsperadoCalculado =
    preview?.totales?.montoEsperado ??
    preview?.totales?.MontoEsperado ??
    (Number(montoInicialActual || 0) + Number(totalEfectivo || 0));
  const cajaAbierta = estado?.abierta || estado?.estado === "Abierto";
  const cierreIdActual =
    preview?.cierre?.id ??
    preview?.cierre?.Id ??
    preview?.cierreId ??
    preview?.CierreId ??
    estado?.caja?.id ??
    estado?.cierre?.id ??
    null;

  const handleVerCobrosTurno = cierreIdActual
    ? () => {
        setShowHistorial(true);
        void loadDetalleCierre(cierreIdActual);
      }
    : undefined;

  const latestCierre = Array.isArray(historial) && historial.length > 0 ? historial[0] : null;

  return (
    <BackofficePageShell maxWidth="7xl" className="space-y-5">
      {error && (
        <div className="animate-in fade-in slide-in-from-top-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Barra superior de pestañas (mismo lenguaje que Reportes) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <nav aria-label="Secciones de caja" className="-mb-px flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("turno")}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
              activeTab === "turno"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
            }`}
          >
            <Wallet className={`h-3.5 w-3.5 ${activeTab === "turno" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Turno actual</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("historial")}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
              activeTab === "historial"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
            }`}
          >
            <History className={`h-3.5 w-3.5 ${activeTab === "historial" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Historial de cierres</span>
            {historial.length > 0 && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                {historial.length}
              </span>
            )}
          </button>
        </nav>
      </div>

      {activeTab === "turno" ? (
        !cajaAbierta ? (
          <CashierStatusCards
            cajaAbierta={cajaAbierta}
            setShowApertura={setShowApertura}
            setShowCierreForm={setShowCierreForm}
            onRefresh={() => void loadAll(historialPage)}
            processing={processing}
            latestCierre={latestCierre}
            currencySymbol={currencySymbol}
          />
        ) : (
          <div className="space-y-5">
            <CashierStatusCards
              cajaAbierta={cajaAbierta}
              montoInicial={montoInicial}
              setMontoInicial={setMontoInicial}
              handleAperturaCaja={handleAperturaCaja}
              setShowCierreForm={setShowCierreForm}
              onRefresh={() => void loadAll(historialPage)}
              processing={processing}
            />
            <CashierPendingOrders items={ordenesPendientes} currencySymbol={currencySymbol} />
            <CashierSummary
              totalVentas={totalVentas}
              totalOrdenes={totalOrdenes}
              totalEfectivo={totalEfectivo}
              totalTarjeta={totalTarjeta}
              totalTransferencia={totalTransferencia}
              montoEsperadoCalculado={montoEsperadoCalculado}
              montoInicialActual={montoInicialActual}
              currencySymbol={currencySymbol}
              onVerCobrosTurno={handleVerCobrosTurno}
              processing={processing}
            />
          </div>
        )
      ) : (
        <CashierHistory
          historial={historial}
          historialPage={historialPage}
          historialTotalPages={historialTotalPages}
          loadAll={loadAll}
          loadDetalleCierre={loadDetalleCierre}
          cierreDetalle={cierreDetalle}
          clearCierreDetalle={clearCierreDetalle}
          processing={processing}
          currencySymbol={currencySymbol}
          onExportExcel={handleExportExcel}
          exportingExcel={exportingExcel}
        />
      )}

      <CashierForms
        showApertura={showApertura}
        setShowApertura={setShowApertura}
        montoInicial={montoInicial}
        setMontoInicial={setMontoInicial}
        handleAperturaCaja={handleAperturaCaja}
        showCierreForm={showCierreForm}
        setShowCierreForm={setShowCierreForm}
        cierreForm={cierreForm}
        setCierreForm={setCierreForm}
        handleCerrarCaja={handleCerrarCaja}
        processing={processing}
        currencySymbol={currencySymbol}
        montoEsperadoEnCaja={montoEsperadoCalculado}
      />
    </BackofficePageShell>
  );
}
