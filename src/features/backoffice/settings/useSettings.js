import { useEffect, useMemo, useState } from "react";
import { backofficeApi } from "../services/backofficeApi.js";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import { POS_EXCHANGE_RATE_UPDATED_EVENT } from "../constants/posEvents.js";
import { tipoCambioInputTextFromApi } from "../utils/currency.js";

const PIN_PEDIDOS_KEY = "PinCancelacionPedidos";

const HIDDEN_PARAM_KEYS = new Set([
  "tipocambiodolar",
  "pincancelacionpedidos",
  "codigocancelacionventa",
  "mesas:habilitarvistazonas",
  "mesas:habilitarvistaplano",
  "tickets:logourl",
  "tickets:companyname",
  "tickets:nombrerestaurante",
  "tickets:direccionrestaurante",
  "tickets:telefonorestaurante",
  "tickets:rucrestaurante",
  "restaurante:habilitarpantallacocina",
  "pos:sonidosnotificacion",
  "mesas:planodistribucion",
]);

function readConfigVal(list, key, fallback = "") {
  const target = key.toLowerCase();
  const found = list.find((cfg) => String(cfg?.clave ?? cfg?.Clave ?? "").toLowerCase() === target);
  if (!found) return fallback;
  const val = found.valor ?? found.Valor;
  return val != null ? String(val) : fallback;
}

async function persistTipoCambioServidor(n) {
  if (!Number.isFinite(n) || n <= 0) return;
  await backofficeApi.updateTipoCambio(n);
  window.dispatchEvent(new CustomEvent(POS_EXCHANGE_RATE_UPDATED_EVENT));
}

export function useSettings() {
  const snackbar = useSnackbar();
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [configForm, setConfigForm] = useState({ clave: "", valor: "", descripcion: "" });
  const [templates, setTemplates] = useState([]);
  const [templatesActivas, setTemplatesActivas] = useState("");
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState({
    id: null,
    nombre: "",
    contenido: "",
    activa: true,
    predeterminada: false,
  });
  const [alertasStockMinimo, setAlertasStockMinimo] = useState(true);
  const [sonidosNotificacion, setSonidosNotificacion] = useState(true);
  const [enableVistaZonas, setEnableVistaZonas] = useState(true);
  const [enableVistaPlano, setEnableVistaPlano] = useState(true);
  const [enablePantallaCocina, setEnablePantallaCocina] = useState(true);
  const [logoUrl, setLogoUrl] = useState("");
  const [appNameInput, setAppNameInput] = useState("");
  const [direccionInput, setDireccionInput] = useState("");
  const [telefonoInput, setTelefonoInput] = useState("");
  const [rucInput, setRucInput] = useState("");
  const [impresoraCaja, setImpresoraCaja] = useState("");
  const [impresoraCocina, setImpresoraCocina] = useState("");
  const [impresoraBar, setImpresoraBar] = useState("");
  const [impresoraComanda, setImpresoraComanda] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [confirmDeleteTemplate, setConfirmDeleteTemplate] = useState({ open: false, id: null });
  const [pinCancelacionInput, setPinCancelacionInput] = useState("");
  const [showPinCancelacion, setShowPinCancelacion] = useState(false);
  const [tipoCambioInput, setTipoCambioInput] = useState(() => tipoCambioInputTextFromApi(null));

  const loadAll = async () => {
    const [config, tmpl, tc] = await Promise.all([
      backofficeApi.configuraciones(),
      backofficeApi.listPlantillasWhatsapp(templatesActivas === "" ? {} : { activas: templatesActivas }),
      backofficeApi.configuracionTipoCambio().catch(() => null),
    ]);
    const list = Array.isArray(config) ? config : config?.items || [];
    setSettings(list);
    setPinCancelacionInput(readConfigVal(list, PIN_PEDIDOS_KEY, ""));
    setTemplates(Array.isArray(tmpl) ? tmpl : tmpl?.items || []);
    setTipoCambioInput(tipoCambioInputTextFromApi(tc));

    setEnableVistaZonas(readConfigVal(list, "Mesas:HabilitarVistaZonas", "true") !== "false");
    setEnableVistaPlano(readConfigVal(list, "Mesas:HabilitarVistaPlano", "true") !== "false");
    setLogoUrl(readConfigVal(list, "Tickets:LogoUrl", ""));
    setAppNameInput(
      readConfigVal(list, "Tickets:CompanyName", "") || readConfigVal(list, "Tickets:NombreRestaurante", ""),
    );
    setDireccionInput(readConfigVal(list, "Tickets:DireccionRestaurante", ""));
    setTelefonoInput(readConfigVal(list, "Tickets:TelefonoRestaurante", ""));
    setRucInput(readConfigVal(list, "Tickets:RucRestaurante", ""));
    setEnablePantallaCocina(readConfigVal(list, "Restaurante:HabilitarPantallaCocina", "true") !== "false");

    const sonidosEnabled = readConfigVal(list, "POS:SonidosNotificacion", "true") !== "false";
    setSonidosNotificacion(sonidosEnabled);
    localStorage.setItem("pos_sonidos_notificacion", sonidosEnabled ? "true" : "false");

    setImpresoraCaja(readConfigVal(list, "Tickets:ImpresoraCaja", ""));
    setImpresoraCocina(readConfigVal(list, "Tickets:ImpresoraCocina", ""));
    setImpresoraBar(readConfigVal(list, "Tickets:ImpresoraBar", ""));
    setImpresoraComanda(readConfigVal(list, "Tickets:ImpresoraComanda", ""));
  };

  useEffect(() => {
    let mounted = true;
    loadAll()
      .catch((e) => mounted && setError(e.message || "No se pudo cargar configuraciones."))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSaving = async (fn, fallbackErr) => {
    setSaving(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      snackbar.error(err?.message || fallbackErr);
    } finally {
      setSaving(false);
    }
  };

  const reloadTemplates = async (activas = templatesActivas) => {
    const data = await backofficeApi.listPlantillasWhatsapp(activas === "" ? {} : { activas });
    setTemplates(Array.isArray(data) ? data : data?.items || []);
  };

  const openConfigEditor = (cfg) => {
    setConfigForm({
      clave: cfg?.clave || "",
      valor: cfg?.valor != null ? String(cfg.valor) : "",
      descripcion: cfg?.descripcion || "",
    });
    setModalOpen(true);
  };

  const saveConfig = async (e) => {
    e.preventDefault();
    await runSaving(async () => {
      await backofficeApi.upsertConfiguracion(configForm.clave, configForm.valor, configForm.descripcion);
      if (String(configForm.clave || "").trim().toLowerCase() === "tipocambiodolar") {
        const n = Number(String(configForm.valor).replace(",", "."));
        await persistTipoCambioServidor(n).catch(() => {});
      }
      await loadAll();
      setModalOpen(false);
      snackbar.success("Configuración guardada.");
    }, "No se pudo guardar la configuración.");
  };

  const openTemplateCreate = () => {
    setTemplateForm({ id: null, nombre: "", contenido: "", activa: true, predeterminada: false });
    setTemplateModalOpen(true);
  };

  const openTemplateEdit = async (id) => {
    await runSaving(async () => {
      const t = await backofficeApi.getPlantillaWhatsapp(id);
      setTemplateForm({
        id: t.id,
        nombre: t.nombre || "",
        contenido: t.contenido || t.mensaje || "",
        activa: t.activa !== false,
        predeterminada: Boolean(t.predeterminada || t.esDefault),
      });
      setTemplateModalOpen(true);
    }, "No se pudo cargar plantilla.");
  };

  const saveTemplate = async (e) => {
    e.preventDefault();
    const nombre = String(templateForm.nombre || "").trim();
    const mensaje = String(templateForm.contenido || "").trim();
    if (!nombre || !mensaje) {
      snackbar.error("Nombre y mensaje son requeridos.");
      return;
    }
    await runSaving(async () => {
      const body = { nombre, mensaje, contenido: mensaje, activa: Boolean(templateForm.activa) };
      let templateId = templateForm.id;
      if (templateForm.id) {
        await backofficeApi.updatePlantillaWhatsapp(templateForm.id, body);
      } else {
        const created = await backofficeApi.createPlantillaWhatsapp(body);
        templateId = created?.id || created?.plantillaId || null;
      }
      if (templateForm.predeterminada && templateId) {
        await backofficeApi.marcarDefaultPlantillaWhatsapp(templateId);
      }
      await reloadTemplates();
      setTemplateModalOpen(false);
      snackbar.success("Plantilla guardada.");
    }, "No se pudo guardar plantilla.");
  };

  const removeTemplate = (id) =>
    runSaving(async () => {
      await backofficeApi.deletePlantillaWhatsapp(id);
      await reloadTemplates();
      snackbar.success("Plantilla eliminada.");
    }, "No se pudo eliminar plantilla.");

  const makeDefaultTemplate = (id) =>
    runSaving(async () => {
      await backofficeApi.marcarDefaultPlantillaWhatsapp(id);
      await reloadTemplates();
      snackbar.success("Plantilla marcada como predeterminada.");
    }, "No se pudo marcar como predeterminada.");

  const saveTipoCambioDolar = async () => {
    const n = Number(String(tipoCambioInput).replace(",", ".").trim());
    if (!Number.isFinite(n) || n <= 0) {
      snackbar.error("Ingresa un tipo de cambio válido (mayor que 0).");
      return;
    }
    await runSaving(async () => {
      await persistTipoCambioServidor(n);
      await loadAll();
      snackbar.success("Tipo de cambio actualizado. El POS usará este valor al cobrar en USD.");
    }, "No se pudo guardar el tipo de cambio.");
  };

  const savePinCancelacion = () =>
    runSaving(async () => {
      const raw = String(pinCancelacionInput ?? "").trim();
      if (!raw) throw new Error("Ingresa el PIN o código de confirmación.");
      await backofficeApi.upsertConfiguracion(
        PIN_PEDIDOS_KEY,
        raw,
        "PIN global para cancelar pedidos (listado, POS y delivery).",
      );
      await loadAll();
      snackbar.success("PIN de cancelación actualizado.");
    }, "No se pudo guardar el PIN.");

  const toggleSetting = (clave, newValue, desc, successMsg, afterSave) =>
    runSaving(async () => {
      await backofficeApi.upsertConfiguracion(clave, String(newValue), desc);
      afterSave?.();
      await loadAll();
      snackbar.success(successMsg);
    }, "Error al actualizar la configuración.");

  const handleToggleVistaZonas = () => {
    const next = !enableVistaZonas;
    if (!next && !enableVistaPlano) {
      snackbar.error("Debe haber al menos una vista de mesas activa.");
      return;
    }
    return toggleSetting(
      "Mesas:HabilitarVistaZonas",
      next,
      "Habilitar la vista de zonas en mesas (true/false)",
      `Vista de Zonas ${next ? "habilitada" : "deshabilitada"}.`,
    );
  };

  const handleToggleVistaPlano = () => {
    const next = !enableVistaPlano;
    if (!next && !enableVistaZonas) {
      snackbar.error("Debe haber al menos una vista de mesas activa.");
      return;
    }
    return toggleSetting(
      "Mesas:HabilitarVistaPlano",
      next,
      "Habilitar la vista de plano físico en mesas (true/false)",
      `Vista de Plano ${next ? "habilitada" : "deshabilitada"}.`,
    );
  };

  const handleTogglePantallaCocina = () => {
    const next = !enablePantallaCocina;
    return toggleSetting(
      "Restaurante:HabilitarPantallaCocina",
      next,
      "Habilitar la pantalla de cocina (KDS) (true/false)",
      `Pantalla de Cocina ${next ? "habilitada" : "deshabilitada"}.`,
      () => window.dispatchEvent(new Event("pos_config_updated")),
    );
  };

  const handleToggleSonidos = () => {
    const next = !sonidosNotificacion;
    return toggleSetting(
      "POS:SonidosNotificacion",
      next,
      "Habilitar sonidos de notificación del sistema (true/false)",
      `Sonidos ${next ? "activados" : "desactivados"}.`,
      () => localStorage.setItem("pos_sonidos_notificacion", String(next)),
    );
  };

  const savePrinters = () =>
    runSaving(async () => {
      await backofficeApi.upsertConfiguracion("Tickets:ImpresoraCaja", impresoraCaja, "Nombre de impresora Windows para Caja/Recibos");
      await backofficeApi.upsertConfiguracion("Tickets:ImpresoraCocina", impresoraCocina, "Nombre de impresora Windows para Cocina");
      await backofficeApi.upsertConfiguracion("Tickets:ImpresoraBar", impresoraBar, "Nombre de impresora Windows para Barra/Bebidas");
      await backofficeApi.upsertConfiguracion("Tickets:ImpresoraComanda", impresoraComanda, "Nombre de impresora Windows para Comandas");
      await loadAll();
      snackbar.success("Configuración de impresoras térmicas actualizada.");
    }, "Error al actualizar impresoras.");

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      snackbar.error("La imagen del logo no debe superar los 5MB.");
      return;
    }
    setUploadingLogo(true);
    try {
      const data = await backofficeApi.subirLogo(file);
      const newUrl = data?.logoUrl ?? data?.LogoUrl ?? "";
      setLogoUrl(newUrl);
      if (newUrl) localStorage.setItem("pos_logo_url", newUrl);
      else localStorage.removeItem("pos_logo_url");
      window.dispatchEvent(new Event("pos_logo_updated"));
      await loadAll();
      snackbar.success("Logo subido y configurado correctamente.");
    } catch (err) {
      snackbar.error(err.message || "Error al subir el logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = () =>
    runSaving(async () => {
      await backofficeApi.upsertConfiguracion("Tickets:LogoUrl", "", "URL relativa para el logo");
      setLogoUrl("");
      localStorage.removeItem("pos_logo_url");
      window.dispatchEvent(new Event("pos_logo_updated"));
      await loadAll();
      snackbar.success("Logo eliminado.");
    }, "Error al eliminar el logo.");

  const saveDatosEstablecimiento = () =>
    runSaving(async () => {
      const nameVal = String(appNameInput || "").trim();
      const dirVal = String(direccionInput || "").trim();
      const telVal = String(telefonoInput || "").trim();
      const rucVal = String(rucInput || "").trim();
      await backofficeApi.upsertConfiguracion("Tickets:CompanyName", nameVal, "Nombre personalizado del negocio/aplicación");
      await backofficeApi.upsertConfiguracion("Tickets:NombreRestaurante", nameVal, "Nombre comercial del restaurante/bar para los tickets impresos y digitales");
      await backofficeApi.upsertConfiguracion("Tickets:DireccionRestaurante", dirVal, "Dirección física del restaurante/bar para los tickets impresos y digitales");
      await backofficeApi.upsertConfiguracion("Tickets:TelefonoRestaurante", telVal, "Teléfono de contacto del restaurante/bar para los tickets impresos y digitales");
      await backofficeApi.upsertConfiguracion("Tickets:RucRestaurante", rucVal, "RUC del establecimiento para los tickets impresos y digitales");

      const syncLocal = (k, v) => (v ? localStorage.setItem(k, v) : localStorage.removeItem(k));
      syncLocal("pos_app_name", nameVal);
      syncLocal("pos_address", dirVal);
      syncLocal("pos_phone", telVal);
      syncLocal("pos_ruc", rucVal);

      window.dispatchEvent(new Event("pos_app_name_updated"));
      await loadAll();
      snackbar.success("Datos del establecimiento actualizados correctamente.");
    }, "Error al actualizar los datos del establecimiento.");

  const filteredParametros = useMemo(
    () =>
      settings.filter((s) => {
        const k = String(s?.clave ?? s?.Clave ?? "").toLowerCase();
        return !HIDDEN_PARAM_KEYS.has(k) && !k.startsWith("tickets:impresora") && !k.startsWith("sistema:");
      }),
    [settings],
  );

  return {
    loading,
    saving,
    error,
    modalOpen,
    setModalOpen,
    configForm,
    setConfigForm,
    templates,
    templatesActivas,
    onChangeTemplatesActivas: async (v) => {
      setTemplatesActivas(v);
      await reloadTemplates(v);
    },
    templateModalOpen,
    setTemplateModalOpen,
    templateForm,
    setTemplateForm,
    alertasStockMinimo,
    onToggleAlertasStock: () => setAlertasStockMinimo((v) => !v),
    sonidosNotificacion,
    enableVistaZonas,
    enableVistaPlano,
    enablePantallaCocina,
    logoUrl,
    appNameInput,
    setAppNameInput,
    direccionInput,
    setDireccionInput,
    telefonoInput,
    setTelefonoInput,
    rucInput,
    setRucInput,
    impresoraCaja,
    setImpresoraCaja,
    impresoraCocina,
    setImpresoraCocina,
    impresoraBar,
    setImpresoraBar,
    impresoraComanda,
    setImpresoraComanda,
    uploadingLogo,
    confirmDeleteTemplate,
    setConfirmDeleteTemplate,
    pinCancelacionInput,
    setPinCancelacionInput,
    showPinCancelacion,
    setShowPinCancelacion,
    tipoCambioInput,
    setTipoCambioInput,
    filteredParametros,
    openConfigEditor,
    saveConfig,
    openTemplateCreate,
    openTemplateEdit,
    saveTemplate,
    removeTemplate,
    makeDefaultTemplate,
    saveTipoCambioDolar,
    savePinCancelacion,
    handleToggleVistaZonas,
    handleToggleVistaPlano,
    handleTogglePantallaCocina,
    handleToggleSonidos,
    savePrinters,
    handleLogoUpload,
    handleRemoveLogo,
    saveDatosEstablecimiento,
  };
}
