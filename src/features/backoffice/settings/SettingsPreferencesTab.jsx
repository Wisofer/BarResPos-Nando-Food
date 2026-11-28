import { cn } from "../../../utils/cn.js";

function ToggleRow({ label, desc, checked, onToggle, disabled }) {
  return (
    <div className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
      <div>
        <p className="text-sm font-bold text-slate-800">{label}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        className={cn(
          "relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50",
          checked ? "bg-blue-600" : "bg-slate-200",
        )}
        aria-pressed={checked}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 transform rounded-full bg-white transition-transform",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}

export function SettingsPreferencesTab({
  alertasStockMinimo,
  onToggleAlertasStock,
  sonidosNotificacion,
  handleToggleSonidos,
  enableVistaZonas,
  handleToggleVistaZonas,
  enableVistaPlano,
  handleToggleVistaPlano,
  enablePantallaCocina,
  handleTogglePantallaCocina,
  saving,
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-[11px] font-black uppercase tracking-widest text-slate-400">
          Preferencias del POS
        </h3>
        <div className="divide-y divide-slate-100">
          <ToggleRow
            label="Alertas Stock Mínimo"
            desc="Avisar cuando se agota"
            checked={alertasStockMinimo}
            onToggle={onToggleAlertasStock}
            disabled={saving}
          />
          <ToggleRow
            label="Sonidos de Notificación"
            desc="Feedback auditivo — guardado en base de datos"
            checked={sonidosNotificacion}
            onToggle={handleToggleSonidos}
            disabled={saving}
          />
          <ToggleRow
            label="Habilitar Vista de Zonas (Lista)"
            desc="Muestra las mesas organizadas en una cuadrícula por zonas"
            checked={enableVistaZonas}
            onToggle={handleToggleVistaZonas}
            disabled={saving}
          />
          <ToggleRow
            label="Habilitar Vista de Plano (Distribución)"
            desc="Muestra las mesas distribuidas de forma física e interactiva"
            checked={enableVistaPlano}
            onToggle={handleToggleVistaPlano}
            disabled={saving}
          />
          <ToggleRow
            label="Habilitar Pantalla de Cocina Digital (KDS)"
            desc="Muestra las comandas digitales en la cocina (desactivar si se usa comandas impresas físicas)"
            checked={enablePantallaCocina}
            onToggle={handleTogglePantallaCocina}
            disabled={saving}
          />
        </div>
      </section>
    </div>
  );
}
