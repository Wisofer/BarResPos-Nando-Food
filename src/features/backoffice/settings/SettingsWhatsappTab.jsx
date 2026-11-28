import { Trash2 } from "lucide-react";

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
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-800">WhatsApp Marketing</h3>
              <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                Plantillas de Factura
              </p>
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
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-[10px] font-bold text-white transition-all hover:bg-blue-700 shadow-sm shadow-blue-500/10 active:scale-95 cursor-pointer"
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
