import { backofficeApi } from "../services/backofficeApi.js";
import { formatCurrency } from "../utils/currency.js";
import {
  PRECUENTA_PRINT_READY_INFO,
  openBackendPrintUrl,
  tryPrintPrecuentaFromPayload,
} from "../utils/backofficePrint.js";
import { posCartToModalLines } from "../utils/posPedido.js";

export function openWhatsappExternalLink(waLink, snackbar) {
  if (window.electronAPI?.openExternal) {
    window.electronAPI.openExternal(waLink);
    snackbar.success("Abriendo WhatsApp.");
    return;
  }
  const win = window.open(waLink, "_blank", "noopener,noreferrer");
  if (!win) {
    snackbar.error("Permite ventanas emergentes para abrir WhatsApp.");
    return;
  }
  snackbar.success("Abriendo WhatsApp.");
}

export async function printDeliveryPrecuenta({ pid, cart, customer, currencySymbol, snackbar }) {
  try {
    const pre = await backofficeApi.deliveryPedidoPrecuenta(pid);
    if (await tryPrintPrecuentaFromPayload(pre)) {
      snackbar.info(PRECUENTA_PRINT_READY_INFO);
      return true;
    }
  } catch (err) {
    if (err?.message === "CANCEL_BY_USER") return false;
  }

  const companyName = (() => {
    try {
      return localStorage.getItem("pos_app_name") || "BarRestPOS";
    } catch {
      return "BarRestPOS";
    }
  })();
  const hasLogo = (() => {
    try {
      return !!localStorage.getItem("pos_logo_url");
    } catch {
      return false;
    }
  })();
  const logoLine = hasLogo ? "       [LOGO]" : `       ${companyName}`;
  const fechaLocal = new Date().toLocaleString("es-NI", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const lines = posCartToModalLines(cart);
  const total = lines.reduce((s, x) => s + x.lineTotal, 0);
  const customerName = String(customer?.nombre ?? "").trim();
  const customerPhone = String(customer?.telefono ?? "").trim();
  const customerDir = String(customer?.direccion ?? "").trim();
  const customerObs = String(customer?.observaciones ?? "").trim();

  let customerBlock = "";
  if (customerName || customerPhone) {
    customerBlock += `\nCLIENTE: ${customerName}`;
    if (customerPhone) customerBlock += `\nTEL:     ${customerPhone}`;
    if (customerDir) customerBlock += `\nDIR:     ${customerDir}`;
    if (customerObs) customerBlock += `\nOBS:     ${customerObs}`;
    customerBlock += "\n------------------------------------------------";
  }

  let fallbackText = `${logoLine}\n       ${companyName}\n------------------------------------------------\nCOMANDA: Delivery #${pid}\nFECHA:  ${fechaLocal}${customerBlock}\nCANT PRODUCTO                PRECIO\n------------------------------------------------\n`;
  lines.forEach((x) => {
    fallbackText += `${String(x.qty).padEnd(6)}${String(x.name).substring(0, 25).padEnd(28)}${formatCurrency(x.lineTotal, currencySymbol).padStart(14)}\n`;
  });
  fallbackText += `------------------------------------------------\nTOTAL:                                ${formatCurrency(total, currencySymbol).padStart(14)}\n------------------------------------------------\n       Comanda Delivery\n       ${fechaLocal}`;

  window.dispatchEvent(
    new CustomEvent("show-ticket-preview", {
      detail: {
        text: fallbackText,
        onConfirmPrint: async () => {
          const printed = await openBackendPrintUrl(`/api/v1/impresion/comanda/${pid}`);
          if (printed) snackbar.success("Enviado a la impresora física.");
          else snackbar.warning("No se pudo imprimir. Verifique la impresora.");
        },
        onCancelPrint: () => {},
      },
    }),
  );
  return true;
}
