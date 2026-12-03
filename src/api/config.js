export const getApiUrl = () => {
  // Si está corriendo en Electron (file://), usa la dirección del backend local empaquetado (puerto 5000)
  if (window.location.protocol === "file:") {
    return "http://localhost:5000";
  }
  // En desarrollo (Vite): si se abre desde otro dispositivo en la LAN (ej. teléfono), usar proxy de Vite ("")
  if (import.meta.env.DEV) {
    if (import.meta.env.VITE_API_URL) {
      return import.meta.env.VITE_API_URL.replace(/\/+$/, "");
    }
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") {
      return "";
    }
    return "http://localhost:5000";
  }
  // En producción web (tablet navegador), usa URL relativa (mismo origen)
  return "";
};
