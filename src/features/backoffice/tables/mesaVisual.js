export function normalizeMesaEstado(status) {
  const s = String(status ?? "Libre").trim();
  const low = s.toLowerCase();
  if (low === "ocupada") return "Ocupada";
  if (low === "reservada") return "Reservada";
  return "Libre";
}

export function mesaEsReservada(table) {
  return normalizeMesaEstado(table?.status) === "Reservada";
}

/** Tarjeta en listado: ocupada (pedido / estado) gana sobre reservada. */
export function mesaEsOcupadaVisual(table) {
  return Boolean(table?.hasActiveOrder);
}

/** Tarjeta en listado: tintado suave con acento superior por estado. */
export function mesaCardShellClass(table) {
  if (mesaEsOcupadaVisual(table)) {
    return {
      shell: "border-rose-300 border-t-4 border-t-rose-500 bg-rose-50/80 text-slate-900 shadow-sm",
      onDark: false,
      estado: "Ocupada",
    };
  }
  if (mesaEsReservada(table)) {
    return {
      shell: "border-violet-300 border-t-4 border-t-violet-500 bg-violet-50/80 text-slate-900 shadow-sm",
      onDark: false,
      estado: "Reservada",
    };
  }
  return {
    shell: "border-slate-200 bg-white text-slate-900 hover:border-indigo-200",
    onDark: false,
    estado: "Libre",
  };
}
