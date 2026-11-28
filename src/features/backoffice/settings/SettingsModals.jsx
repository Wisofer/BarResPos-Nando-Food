import { BackofficeDialog } from "../components/BackofficeDialog.jsx";
import { ConfirmModal } from "../../../components/ui/ConfirmModal.jsx";
import {
  modalFormBodyScrollClass,
  modalFormFooterClass,
  modalFormRootClass,
  modalInputTouchClass,
} from "../utils/modalResponsiveClasses.js";

export function SettingsModals({
  saving,
  modalOpen,
  setModalOpen,
  configForm,
  setConfigForm,
  saveConfig,
  templateModalOpen,
  setTemplateModalOpen,
  templateForm,
  setTemplateForm,
  saveTemplate,
  confirmDeleteTemplate,
  setConfirmDeleteTemplate,
  removeTemplate,
}) {
  return (
    <>
      {modalOpen && (
        <BackofficeDialog maxWidthClass="max-w-md" onBackdropClick={saving ? undefined : () => setModalOpen(false)}>
          <form onSubmit={saveConfig} className={modalFormRootClass}>
            <h3 className="shrink-0 text-lg font-semibold text-slate-800">Editar configuración</h3>
            <div className={modalFormBodyScrollClass}>
              <input
                value={configForm.clave}
                onChange={(e) => setConfigForm((f) => ({ ...f, clave: e.target.value }))}
                placeholder="Clave"
                className={modalInputTouchClass}
                required
              />
              <input
                value={configForm.valor}
                onChange={(e) => setConfigForm((f) => ({ ...f, valor: e.target.value }))}
                placeholder="Valor"
                className={modalInputTouchClass}
                required
              />
              <textarea
                value={configForm.descripcion}
                onChange={(e) => setConfigForm((f) => ({ ...f, descripcion: e.target.value }))}
                placeholder="Descripción (opcional)"
                className={modalInputTouchClass}
                rows={3}
              />
            </div>
            <div className={modalFormFooterClass}>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 sm:w-auto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-primary-600 px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-50 sm:w-auto"
              >
                {saving ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </form>
        </BackofficeDialog>
      )}

      {templateModalOpen && (
        <BackofficeDialog maxWidthClass="max-w-lg" onBackdropClick={saving ? undefined : () => setTemplateModalOpen(false)}>
          <form onSubmit={saveTemplate} className={modalFormRootClass}>
            <h3 className="shrink-0 text-lg font-semibold text-slate-800">
              {templateForm.id ? "Editar plantilla WhatsApp" : "Nueva plantilla WhatsApp"}
            </h3>
            <div className={modalFormBodyScrollClass}>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Nombre *
                </label>
                <input
                  value={templateForm.nombre}
                  onChange={(e) => setTemplateForm((f) => ({ ...f, nombre: e.target.value }))}
                  placeholder="Ej: Plantilla por Defecto"
                  className={modalInputTouchClass}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Mensaje *
                </label>
                <textarea
                  value={templateForm.contenido}
                  onChange={(e) => setTemplateForm((f) => ({ ...f, contenido: e.target.value }))}
                  placeholder={"Hola {NombreCliente},\n\nLe enviamos el detalle de su pedido:\n{DetallePedido}\n…"}
                  className={modalInputTouchClass}
                  rows={8}
                  required
                />
                <p className="mt-1 text-xs text-slate-500">
                  Usa las variables: {"{NombreRestaurante}"}, {"{NombreCliente}"}, {"{NumeroFactura}"}, {"{Monto}"},{" "}
                  {"{Mes}"}, {"{Estado}"}, {"{DetallePedido}"}
                </p>
                <p className="mt-1 text-xs text-primary-700">
                  Puedes personalizar el mensaje libremente y dejar solo las variables que necesites.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={templateForm.activa}
                  onChange={(e) => setTemplateForm((f) => ({ ...f, activa: e.target.checked }))}
                />
                Activa
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={templateForm.predeterminada}
                  onChange={(e) => setTemplateForm((f) => ({ ...f, predeterminada: e.target.checked }))}
                />
                Marcar como predeterminada
              </label>
            </div>
            <div className={modalFormFooterClass}>
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 sm:w-auto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-primary-600 px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-50 sm:w-auto"
              >
                {saving ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </form>
        </BackofficeDialog>
      )}

      <ConfirmModal
        open={confirmDeleteTemplate.open}
        onClose={() => setConfirmDeleteTemplate({ open: false, id: null })}
        onConfirm={async () => {
          if (confirmDeleteTemplate.id) await removeTemplate(confirmDeleteTemplate.id);
        }}
        title="Eliminar plantilla"
        message="¿Deseas eliminar esta plantilla de WhatsApp?"
        confirmLabel="Eliminar"
        variant="danger"
        loading={saving}
      />
    </>
  );
}
