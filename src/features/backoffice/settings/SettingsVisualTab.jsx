import { Image, Sliders } from "lucide-react";
import { resolveBackendAssetUrl } from "../utils/backofficePrint.js";

export function SettingsVisualTab({
  logoUrl,
  uploadingLogo,
  saving,
  handleLogoUpload,
  handleRemoveLogo,
  appNameInput,
  setAppNameInput,
  direccionInput,
  setDireccionInput,
  telefonoInput,
  setTelefonoInput,
  rucInput,
  setRucInput,
  saveDatosEstablecimiento,
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Image className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Identidad Visual (Logo del POS)</h3>
            <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Tickets y Pantallas</p>
          </div>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-2 overflow-hidden">
            {logoUrl ? (
              <img
                src={resolveBackendAssetUrl(logoUrl)}
                alt="Logo del negocio"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Sin Logo</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <label
              htmlFor="logo-file-upload"
              className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              Seleccionar archivo de imagen
            </label>
            <div className="flex items-center gap-3">
              <input
                id="logo-file-upload"
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleLogoUpload}
                disabled={uploadingLogo || saving}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => document.getElementById("logo-file-upload")?.click()}
                disabled={uploadingLogo || saving}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                {uploadingLogo ? "Subiendo..." : "Subir nuevo logo"}
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => void handleRemoveLogo()}
                  disabled={uploadingLogo || saving}
                  className="text-xs font-bold text-red-500 hover:text-red-600 disabled:opacity-50 cursor-pointer"
                >
                  Eliminar
                </button>
              )}
            </div>
            <p className="mt-1 text-[10px] text-slate-400">PNG, JPG o WEBP (máx. 5MB).</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Datos del Establecimiento</h3>
            <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">
              Personalización del Sistema y Tickets
            </p>
          </div>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="company-name-input" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Nombre comercial
              </label>
              <input
                id="company-name-input"
                type="text"
                value={appNameInput}
                onChange={(e) => setAppNameInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Ej. BarRestPOS"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="direccion-input" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Dirección del Establecimiento
              </label>
              <input
                id="direccion-input"
                type="text"
                value={direccionInput}
                onChange={(e) => setDireccionInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Ej. Managua, Nicaragua"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="telefono-input" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Teléfono de contacto
              </label>
              <input
                id="telefono-input"
                type="text"
                value={telefonoInput}
                onChange={(e) => setTelefonoInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Ej. +505 8888-8888"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="ruc-input" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                RUC del Establecimiento
              </label>
              <input
                id="ruc-input"
                type="text"
                value={rucInput}
                onChange={(e) => setRucInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Ej. J0310000000000"
                autoComplete="off"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => void saveDatosEstablecimiento()}
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-sm shadow-indigo-500/10 transition-all duration-200 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
