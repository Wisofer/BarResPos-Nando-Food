import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "react-loading-skeleton/dist/skeleton.css";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./contexts/AuthContext.jsx";
import { SnackbarProvider } from "./contexts/SnackbarContext.jsx";
import { reportClientError } from "./utils/telemetry.js";

window.addEventListener("error", (event) => {
  reportClientError({
    source: "FRONTEND ERROR",
    message: event?.message || "Error inesperado en pantalla",
    details: event?.error?.stack || `${event?.filename || ""}:${event?.lineno || ""}`,
  });
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event?.reason;
  reportClientError({
    source: "FRONTEND PROMISE",
    message: reason instanceof Error ? reason.message : String(reason || "Promesa rechazada"),
    details: reason instanceof Error ? reason.stack || "" : "",
  });
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <SnackbarProvider>
        <App />
      </SnackbarProvider>
    </AuthProvider>
  </StrictMode>
);
