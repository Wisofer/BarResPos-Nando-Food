import { backofficeApi } from "../services/backofficeApi.js";
import { getToken } from "../../../api/token.js";
import { formatCurrency } from "../utils/currency.js";
import {
  openBackendPrintUrl,
  resolveBackendAssetUrl,
  withImpressionAccessTokenQuery,
} from "../utils/backofficePrint.js";
import {
  getOrdenItems,
  getPedidoMontoNumeric,
  mapBackendItemsToCart,
  posCartToModalLines,
  unwrapEnvelope,
} from "../utils/posPedido.js";

function dispatchTicketPreview(text, ordenId, snackbar) {
  window.dispatchEvent(
    new CustomEvent("show-ticket-preview", {
      detail: {
        text,
        onConfirmPrint: async () => {
          const printed = await openBackendPrintUrl(`/api/v1/impresion/comanda/${ordenId}`);
          if (printed) snackbar.success("Enviado a la impresora física.");
          else snackbar.warning("No se pudo imprimir. Verifique la impresora.");
        },
        onCancelPrint: () => {},
      },
    }),
  );
}

export async function printTablePrecuentaPreview({
  ordenId,
  posTable,
  cartSnapshot,
  currencySymbol,
  snackbar,
}) {
  const companyName = (() => {
    try {
      return localStorage.getItem("pos_app_name") || "BarRestPOS";
    } catch {
      return "BarRestPOS";
    }
  })();

  let text = "";
  try {
    const fetchUrl = withImpressionAccessTokenQuery(
      resolveBackendAssetUrl(`/api/v1/impresion/comanda/${ordenId}/preview`),
    );
    const res = await fetch(fetchUrl, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (res.ok) {
      const data = await res.json();
      text = String(data.preview || "")
        .replace(/^[ \t]*\[LOGO DEL NEGOCIO\][ \t]*\n?/m, "")
        .replace(/BarResPos/gi, companyName);
    }
  } catch {
    // Fallback local
  }

  if (text) {
    dispatchTicketPreview(text, ordenId, snackbar);
    return;
  }

  let lines = posCartToModalLines(cartSnapshot);
  if (lines.length === 0) {
    const raw = await backofficeApi.getMesaOrdenActiva(posTable.id);
    const order = unwrapEnvelope(raw);
    if (!order) throw new Error("No hay orden para imprimir.");
    const backendItems = getOrdenItems(order);
    if (!backendItems?.length) throw new Error("No hay productos en la orden.");
    lines = posCartToModalLines(mapBackendItemsToCart(backendItems));
  }

  let total = lines.reduce((s, x) => s + x.lineTotal, 0);
  if (ordenId) {
    try {
      const pedido = await backofficeApi.getPedido(ordenId);
      const m = getPedidoMontoNumeric(pedido);
      if (m != null) total = m;
    } catch {
      // ignore
    }
  }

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
  let fallbackText = `${logoLine}\n       ${companyName}\n------------------------------------------------\nCOMANDA: ${ordenId}\nMESA:   ${posTable.displayId}\nFECHA:  ${fechaLocal}\n------------------------------------------------\nCANT PRODUCTO                PRECIO\n------------------------------------------------\n`;
  lines.forEach((x) => {
    fallbackText += `${String(x.qty).padEnd(6)}${String(x.name).substring(0, 25).padEnd(28)}${formatCurrency(x.lineTotal, currencySymbol).padStart(14)}\n`;
  });
  fallbackText += `------------------------------------------------\nTOTAL:                                ${formatCurrency(total, currencySymbol).padStart(14)}\n------------------------------------------------\n       Comanda para mesero\n       ${fechaLocal}`;

  dispatchTicketPreview(fallbackText, ordenId, snackbar);
}
