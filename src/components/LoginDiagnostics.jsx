import { useState } from "react";

export function LoginDiagnostics({ support }) {
  const [supportStatus, setSupportStatus] = useState(null);
  const [supportMessage, setSupportMessage] = useState("");
  const [supportBusy, setSupportBusy] = useState(false);

  const showSupportStatus = async () => {
    setSupportBusy(true);
    setSupportMessage("");
    try {
      setSupportStatus(await support.getSupportStatus());
    } catch {
      setSupportMessage("No se pudo consultar el diagnóstico.");
    } finally {
      setSupportBusy(false);
    }
  };

  const exportSupportReport = async () => {
    setSupportBusy(true);
    setSupportMessage("");
    try {
      if (await support.exportSupportReport()) setSupportMessage("Informe guardado.");
    } catch {
      setSupportMessage("No se pudo guardar el informe.");
    } finally {
      setSupportBusy(false);
    }
  };

  return (
    <div className="mt-4 text-center text-sm text-slate-700">
      <button type="button" onClick={showSupportStatus} disabled={supportBusy} className="font-semibold text-primary-700 underline">
        Diagnóstico del sistema
      </button>
      {supportStatus && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <p>Versión instalada {supportStatus.version}</p>
          <p>{{
            pendiente: "Servidor pendiente de inicio",
            iniciando: "Iniciando el servidor",
            "proceso-iniciado": "Proceso del servidor iniciado",
            detenido: "Proceso del servidor detenido",
            error: "Error al iniciar el servidor",
          }[supportStatus.backendState]}</p>
          <button type="button" onClick={exportSupportReport} disabled={supportBusy} className="mt-2 font-semibold text-primary-700 underline">
            Exportar informe de soporte
          </button>
        </div>
      )}
      {supportMessage && <p className="mt-2" role="status">{supportMessage}</p>}
    </div>
  );
}
