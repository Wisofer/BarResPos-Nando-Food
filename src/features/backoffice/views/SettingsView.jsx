import { useState } from "react";
import { Image, KeyRound, Printer, Settings, Sliders } from "lucide-react";
import { BackofficePageShell, SettingsSkeleton } from "../components/Skeletons.jsx";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { cn } from "../../../utils/cn.js";
import { useSettings } from "../settings/useSettings.js";
import { SettingsGeneralTab } from "../settings/SettingsGeneralTab.jsx";
import { SettingsVisualTab } from "../settings/SettingsVisualTab.jsx";
import { SettingsPreferencesTab } from "../settings/SettingsPreferencesTab.jsx";
import { SettingsPrintersTab } from "../settings/SettingsPrintersTab.jsx";
import { SettingsSecurityTab } from "../settings/SettingsSecurityTab.jsx";
import { SettingsWhatsappTab, WhatsappIcon } from "../settings/SettingsWhatsappTab.jsx";
import { SettingsModals } from "../settings/SettingsModals.jsx";

const SETTINGS_TABS = [
  { id: "general", label: "General & Moneda", icon: Sliders, desc: "Moneda y tipo de cambio" },
  { id: "visual", label: "Identidad Visual", icon: Image, desc: "Logo del negocio para tickets" },
  { id: "preferencias", label: "Preferencias POS", icon: Settings, desc: "Alertas, sonidos y vistas" },
  { id: "impresoras", label: "Impresoras", icon: Printer, desc: "Configuración térmica" },
  { id: "seguridad", label: "Seguridad", icon: KeyRound, desc: "PIN de cancelación de pedidos" },
  { id: "whatsapp", label: "WhatsApp", icon: WhatsappIcon, desc: "Plantillas de facturación" },
];

export function SettingsView() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("general");
  const s = useSettings();

  if (s.loading) return <SettingsSkeleton />;

  return (
    <BackofficePageShell maxWidth="5xl" className="pb-8">
      {s.error && (
        <div className="mb-6 animate-in slide-in-from-top-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-medium text-red-600 fade-in">
          {s.error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <nav className="flex flex-row gap-2 overflow-x-auto pb-3 lg:flex-col lg:overflow-x-visible lg:pb-0">
            {SETTINGS_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex flex-1 items-center gap-3 rounded-xl p-3 text-left transition-all duration-200 cursor-pointer min-w-[160px] lg:min-w-0",
                    isActive
                      ? "bg-indigo-50/90 text-indigo-700 border border-indigo-200 shadow-sm shadow-indigo-500/5 font-bold"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300",
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                      isActive
                        ? "bg-indigo-100 text-indigo-600"
                        : tab.id === "whatsapp"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-slate-100 text-slate-500",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="text-xs font-bold leading-none">{tab.label}</p>
                    <p
                      className={cn(
                        "mt-1.5 hidden text-[9px] font-medium leading-none lg:block",
                        isActive ? "text-indigo-500" : "text-slate-400",
                      )}
                    >
                      {tab.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="lg:col-span-8">
          {activeTab === "general" && (
            <SettingsGeneralTab
              user={user}
              tipoCambioInput={s.tipoCambioInput}
              setTipoCambioInput={s.setTipoCambioInput}
              saveTipoCambioDolar={s.saveTipoCambioDolar}
              filteredParametros={s.filteredParametros}
              openConfigEditor={s.openConfigEditor}
              saving={s.saving}
            />
          )}

          {activeTab === "visual" && (
            <SettingsVisualTab
              logoUrl={s.logoUrl}
              uploadingLogo={s.uploadingLogo}
              saving={s.saving}
              handleLogoUpload={s.handleLogoUpload}
              handleRemoveLogo={s.handleRemoveLogo}
              appNameInput={s.appNameInput}
              setAppNameInput={s.setAppNameInput}
              direccionInput={s.direccionInput}
              setDireccionInput={s.setDireccionInput}
              telefonoInput={s.telefonoInput}
              setTelefonoInput={s.setTelefonoInput}
              rucInput={s.rucInput}
              setRucInput={s.setRucInput}
              saveDatosEstablecimiento={s.saveDatosEstablecimiento}
            />
          )}

          {activeTab === "preferencias" && (
            <SettingsPreferencesTab
              alertasStockMinimo={s.alertasStockMinimo}
              onToggleAlertasStock={s.onToggleAlertasStock}
              sonidosNotificacion={s.sonidosNotificacion}
              handleToggleSonidos={s.handleToggleSonidos}
              enableVistaZonas={s.enableVistaZonas}
              handleToggleVistaZonas={s.handleToggleVistaZonas}
              enableVistaPlano={s.enableVistaPlano}
              handleToggleVistaPlano={s.handleToggleVistaPlano}
              enablePantallaCocina={s.enablePantallaCocina}
              handleTogglePantallaCocina={s.handleTogglePantallaCocina}
              saving={s.saving}
            />
          )}

          {activeTab === "impresoras" && (
            <SettingsPrintersTab
              impresoraCaja={s.impresoraCaja}
              setImpresoraCaja={s.setImpresoraCaja}
              impresoraCocina={s.impresoraCocina}
              setImpresoraCocina={s.setImpresoraCocina}
              impresoraBar={s.impresoraBar}
              setImpresoraBar={s.setImpresoraBar}
              impresoraComanda={s.impresoraComanda}
              setImpresoraComanda={s.setImpresoraComanda}
              savePrinters={s.savePrinters}
              saving={s.saving}
            />
          )}

          {activeTab === "seguridad" && (
            <SettingsSecurityTab
              pinCancelacionInput={s.pinCancelacionInput}
              setPinCancelacionInput={s.setPinCancelacionInput}
              showPinCancelacion={s.showPinCancelacion}
              setShowPinCancelacion={s.setShowPinCancelacion}
              savePinCancelacion={s.savePinCancelacion}
              saving={s.saving}
            />
          )}

          {activeTab === "whatsapp" && (
            <SettingsWhatsappTab
              templates={s.templates}
              templatesActivas={s.templatesActivas}
              onChangeActivas={s.onChangeTemplatesActivas}
              openTemplateCreate={s.openTemplateCreate}
              openTemplateEdit={s.openTemplateEdit}
              makeDefaultTemplate={s.makeDefaultTemplate}
              onRequestDeleteTemplate={(id) => s.setConfirmDeleteTemplate({ open: true, id })}
            />
          )}
        </div>
      </div>

      <SettingsModals
        saving={s.saving}
        modalOpen={s.modalOpen}
        setModalOpen={s.setModalOpen}
        configForm={s.configForm}
        setConfigForm={s.setConfigForm}
        saveConfig={s.saveConfig}
        templateModalOpen={s.templateModalOpen}
        setTemplateModalOpen={s.setTemplateModalOpen}
        templateForm={s.templateForm}
        setTemplateForm={s.setTemplateForm}
        saveTemplate={s.saveTemplate}
        confirmDeleteTemplate={s.confirmDeleteTemplate}
        setConfirmDeleteTemplate={s.setConfirmDeleteTemplate}
        removeTemplate={s.removeTemplate}
      />
    </BackofficePageShell>
  );
}
