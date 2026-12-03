import { Trash2 } from "lucide-react";

export function WhatsappIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.77 14.07c-.24.68-1.4 1.3-1.94 1.38-.49.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.14.15-.3.3-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
    </svg>
  );
}

export function SettingsWhatsappTab({
  templates,
  templatesActivas,
  onChangeActivas,
  openTemplateCreate,
  openTemplateEdit,
  makeDefaultTemplate,
  onRequestDeleteTemplate,
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <WhatsappIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-800">WhatsApp Marketing</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                  Plantillas de Factura
                </p>
              </div>
            </div>
            <select
              value={templatesActivas}
              onChange={(e) => void onChangeActivas(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600 cursor-pointer"
            >
              <option value="">Todas</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </select>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Plantillas</p>
            <button
              type="button"
              onClick={openTemplateCreate}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[10px] font-bold text-white transition-all hover:bg-indigo-700 shadow-sm shadow-indigo-500/10 active:scale-95 cursor-pointer"
            >
              + NUEVA
            </button>
          </div>

          <div className="space-y-3">
            {templates.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Vacío</p>
              </div>
            )}
            {templates.map((t, i) => (
              <div
                key={t.id || i}
                className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white hover:shadow-sm"
              >
                <div className="mb-3">
                  <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      {t.nombre || "Sin Nombre"}
                      {(t.predeterminada || t.esDefault) && (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[8px] font-bold text-emerald-600 ring-1 ring-emerald-100">
                          DEFAULT
                        </span>
                      )}
                    </h4>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteTemplate(t.id)}
                      className="text-slate-300 hover:text-red-500 cursor-pointer"
                      aria-label="Eliminar plantilla"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                    {t.contenido || t.mensaje || "Sin contenido…"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openTemplateEdit(t.id)}
                    className="text-[10px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    EDITAR
                  </button>
                  <button
                    type="button"
                    onClick={() => makeDefaultTemplate(t.id)}
                    className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                  >
                    DEFAULT
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
