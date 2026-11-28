import { useCallback, useState } from "react";
import { backofficeApi } from "../../services/backofficeApi.js";

const PIN_COSTOS_KEY = "PinModuloCostos";
const PIN_GLOBAL_KEY = "PinCancelacionPedidos";

export function useCostosPin(notify) {
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [configuredPin, setConfiguredPin] = useState(null);
  const [hasCustomCostosPin, setHasCustomCostosPin] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [savingPin, setSavingPin] = useState(false);

  const hydrateFromConfigs = useCallback((cfgRes) => {
    const cfgList = Array.isArray(cfgRes) ? cfgRes : cfgRes?.items || [];
    const customPinRow = cfgList.find((c) => String(c?.clave ?? c?.Clave ?? "") === PIN_COSTOS_KEY);
    const globalPinRow = cfgList.find((c) => String(c?.clave ?? c?.Clave ?? "") === PIN_GLOBAL_KEY);
    const customVal = String(customPinRow?.valor ?? customPinRow?.Valor ?? "").trim();
    const globalVal = String(globalPinRow?.valor ?? globalPinRow?.Valor ?? "").trim();
    if (customVal) {
      setConfiguredPin(customVal);
      setHasCustomCostosPin(true);
    } else {
      setConfiguredPin(globalVal || "0000");
      setHasCustomCostosPin(false);
    }
  }, []);

  const handleUnlockSubmit = (e) => {
    e.preventDefault();
    const entered = pinInput.trim();
    if (!entered) {
      setPinError("Ingresa el PIN de seguridad.");
      return;
    }
    if (configuredPin === null) {
      setPinError("Cargando configuración de seguridad, intenta de nuevo.");
      return;
    }
    if (entered !== configuredPin) {
      setPinError("PIN incorrecto. Verifica e intenta nuevamente.");
      setPinInput("");
      return;
    }
    setPinError("");
    setPinInput("");
    setPinUnlocked(true);
  };

  const openPinModal = () => {
    setNewPinInput("");
    setConfirmPinInput("");
    setPinModalOpen(true);
  };

  const handleSaveCustomPin = async (e) => {
    e.preventDefault();
    const p1 = newPinInput.trim();
    const p2 = confirmPinInput.trim();
    if (p1.length < 4) {
      notify("El PIN debe tener al menos 4 dígitos o caracteres.", "error");
      return;
    }
    if (p1 !== p2) {
      notify("Los dos PIN ingresados no coinciden.", "error");
      return;
    }
    setSavingPin(true);
    try {
      await backofficeApi.upsertConfiguracion(
        PIN_COSTOS_KEY,
        p1,
        "PIN exclusivo de acceso al módulo de Costos, Escandallos y Recetas",
      );
      setConfiguredPin(p1);
      setHasCustomCostosPin(true);
      setPinModalOpen(false);
      setNewPinInput("");
      setConfirmPinInput("");
      notify("PIN exclusivo de Costos guardado en SQLite.", "success");
    } catch (err) {
      notify(err?.message || "No se pudo guardar el PIN en el servidor.", "error");
    } finally {
      setSavingPin(false);
    }
  };

  return {
    pinUnlocked,
    setPinUnlocked,
    configuredPin,
    hasCustomCostosPin,
    pinInput,
    setPinInput,
    pinError,
    setPinError,
    pinModalOpen,
    setPinModalOpen,
    newPinInput,
    setNewPinInput,
    confirmPinInput,
    setConfirmPinInput,
    savingPin,
    hydrateFromConfigs,
    handleUnlockSubmit,
    openPinModal,
    handleSaveCustomPin,
  };
}
