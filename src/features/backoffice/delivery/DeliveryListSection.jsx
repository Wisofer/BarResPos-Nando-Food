import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, LayoutGrid, List, MapPin, Pencil, Phone, Plus, Search, ShoppingBag, X } from "lucide-react";
import { ListSkeleton } from "../components/Skeletons.jsx";
import { CancelPedidoPinModal } from "../components/CancelPedidoPinModal.jsx";
import { formatCurrency } from "../utils/currency.js";

const DELIVERY_VIEW_MODE_KEY = "barrespos_delivery_view_mode";
const PAGE_SIZE_LIST = 15;
const PAGE_SIZE_GRID = 12;

function readInitialViewMode() {
  try {
    const saved = localStorage.getItem(DELIVERY_VIEW_MODE_KEY);
    return saved === "grid" || saved === "list" ? saved : "list";
  } catch {
    return "list";
  }
}

function isClosedStatus(estado) {
  return estado === "Pagado" || estado === "Cancelado";
}

function statusClass(status) {
  if (status === "Listo") return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60";
  if (status === "Entregado") return "bg-blue-50 text-blue-700 ring-1 ring-blue-200/60";
  if (status === "Despacho") return "bg-violet-50 text-violet-700 ring-1 ring-violet-200/60";
  if (status === "Pagado") return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60";
  if (status === "Cancelado") return "bg-rose-50 text-rose-700 ring-1 ring-rose-200/60";
  return "bg-amber-50 text-amber-700 ring-1 ring-amber-200/60";
}

function motoToneClass(status) {
  if (status === "Pagado") return "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70";
  if (status === "Cancelado") return "bg-rose-50 text-rose-500 ring-1 ring-rose-200/70";
  if (status === "Listo" || status === "Despacho" || status === "Entregado") {
    return "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70";
  }
  return "bg-amber-50 text-amber-600 ring-1 ring-amber-200/70";
}

function cardBannerGradient(status) {
  if (status === "Pagado") return "from-emerald-50/90 via-emerald-50/40 to-white border-b border-emerald-100/70";
  if (status === "Cancelado") return "from-rose-50/80 via-rose-50/30 to-white border-b border-rose-100/70";
  if (status === "Listo" || status === "Despacho" || status === "Entregado") {
    return "from-indigo-50/90 via-indigo-50/40 to-white border-b border-indigo-100/70";
  }
  return "from-amber-50/90 via-amber-50/40 to-white border-b border-amber-100/70";
}

function formatDateTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "" };
  const date = d.toLocaleDateString("es-NI", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const time = d.toLocaleTimeString("es-NI", { hour: "2-digit", minute: "2-digit", hour12: false });
  return { date, time };
}

function DeliveryMotoIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="5.5" cy="17.5" r="2.75" />
      <circle cx="18.5" cy="17.5" r="2.75" />
      <path d="M5.5 17.5h4.2l2.6-5.5h3.9l2.3 5.5" />
      <path d="M12.3 12 10.8 8.5H8" />
      <path d="M16.2 12l-.9-3.5h2.2" />
      <rect x="3.5" y="7" width="4.5" height="3.5" rx="0.8" />
    </svg>
  );
}

function WhatsappIcon({ className = "h-4 w-4" }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className={className}>
      <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
    </svg>
  );
}

function DeliveryRowActions({ row, isCajeroOrAdmin, actionBusy, onViewSaved, onEditSaved, onSendWhatsapp, onOpenCancelPin }) {
  const closed = isClosedStatus(row.estado);
  const phone = String(row.customer?.telefono || "").trim();

  return (
    <div className="flex items-center justify-end gap-1.5">
      {isCajeroOrAdmin && (
        <button
          type="button"
          onClick={() => void onViewSaved(row)}
          disabled={actionBusy}
          title="Ver detalle"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
        >
          <Eye className="h-4 w-4" />
        </button>
      )}
      {!closed && (
        <button
          type="button"
          onClick={() => void onEditSaved(row)}
          disabled={actionBusy}
          title="Editar pedido"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-indigo-600 disabled:opacity-40 cursor-pointer"
        >
          <Pencil className="h-4 w-4" />
        </button>
      )}
      {phone && (
        <button
          type="button"
          onClick={() => void onSendWhatsapp(row)}
          disabled={actionBusy}
          title="Enviar por WhatsApp"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40 cursor-pointer"
        >
          <WhatsappIcon />
        </button>
      )}
      {!closed && (
        <button
          type="button"
          onClick={() => onOpenCancelPin(row)}
          disabled={actionBusy}
          title="Cancelar pedido"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function DeliveryListSection({
  cajaAbierta,
  listSearch,
  setListSearch,
  actionBusy,
  listLoading,
  listRows,
  currencySymbol,
  isCajeroOrAdmin,
  onNewDelivery,
  onViewSaved,
  onEditSaved,
  onSendWhatsapp,
  onOpenCancelPin,
  cancelDeliveryPin,
  onCloseCancelPin,
  onConfirmCancelPin,
}) {
  const [viewMode, setViewMode] = useState(readInitialViewMode);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const pageSize = viewMode === "grid" ? PAGE_SIZE_GRID : PAGE_SIZE_LIST;

  const changeViewMode = (mode) => {
    setViewMode(mode);
    setPage(1);
    try {
      localStorage.setItem(DELIVERY_VIEW_MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

  const { activeRows, paidRows, cancelledRows, orderedRows } = useMemo(() => {
    const active = listRows.filter((row) => !isClosedStatus(row.estado));
    const paid = listRows.filter((row) => row.estado === "Pagado");
    const cancelled = listRows.filter((row) => row.estado === "Cancelado");
    const closed = listRows.filter((row) => isClosedStatus(row.estado));

    let base = [...active, ...closed];
    if (statusFilter === "active") base = active;
    else if (statusFilter === "paid") base = paid;
    else if (statusFilter === "cancelled") base = cancelled;

    return {
      activeRows: active,
      paidRows: paid,
      cancelledRows: cancelled,
      orderedRows: base,
    };
  }, [listRows, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(orderedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const pagedRows = orderedRows.slice(startIndex, startIndex + pageSize);
  const endIndex = startIndex + pagedRows.length;

  const filterTabs = [
    { id: "all", label: "Todos", count: listRows.length },
    { id: "active", label: "En curso", count: activeRows.length, dot: activeRows.length > 0 },
    { id: "paid", label: "Pagados", count: paidRows.length },
    { id: "cancelled", label: "Cancelados", count: cancelledRows.length },
  ];

  return (
    <>
      <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        {/* Toolbar superior */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-sm font-medium text-slate-600">Gestión de pedidos a domicilio</p>
            {cajaAbierta === false && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                Caja cerrada
              </span>
            )}
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <label className="group relative inline-flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-500 transition focus-within:border-indigo-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100 sm:w-[270px]">
              <Search className="h-4 w-4 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
              <input
                value={listSearch}
                onChange={(e) => {
                  setListSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar código, cliente o teléfono"
                className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 outline-none"
              />
            </label>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              {/* Selector de vista idéntico a Productos */}
              <div className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50/70 p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => changeViewMode("grid")}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-white text-indigo-600 shadow-sm border border-slate-200/50"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                  title="Vista Tarjetas"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => changeViewMode("list")}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer ${
                    viewMode === "list"
                      ? "bg-white text-indigo-600 shadow-sm border border-slate-200/50"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                  title="Vista Tabla"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => void onNewDelivery()}
                disabled={actionBusy || !cajaAbierta}
                title={!cajaAbierta ? "Abre caja en el menú Caja para tomar pedidos" : undefined}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Nuevo pedido
              </button>
            </div>
          </div>
        </div>

        {/* Filtros rápidos tipo pill */}
        {!listLoading && listRows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterTabs.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.id);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    {tab.dot && <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-amber-400" : "bg-amber-500"}`} />}
                    <span>{tab.label}</span>
                    <span className={`tabular-nums ${active ? "text-slate-300" : "text-slate-400"}`}>({tab.count})</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400 tabular-nums">
              {orderedRows.length > 0
                ? `Mostrando ${startIndex + 1}–${endIndex} de ${orderedRows.length}`
                : "Sin registros"}
            </p>
          </div>
        )}

        {listLoading ? (
          <div className="py-4">
            <ListSkeleton rows={5} />
          </div>
        ) : pagedRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <ShoppingBag className="mx-auto mb-3 h-9 w-9 text-slate-300" />
            <p className="text-sm font-medium text-slate-600">
              {listSearch.trim()
                ? "Sin resultados para la búsqueda"
                : statusFilter === "active"
                  ? "No hay pedidos en curso en este momento"
                  : "Sin pedidos delivery en esta vista"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {listSearch.trim() ? "Prueba con otros términos" : "Crea un nuevo pedido o cambia el filtro"}
            </p>
          </div>
        ) : viewMode === "list" ? (
          /* Vista por defecto: Tabla limpia unificada (En curso arriba + historial debajo) */
          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Pedido</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {pagedRows.map((x) => {
                  const dt = formatDateTime(x.createdAt);
                  const phone = String(x.customer?.telefono || "").trim();
                  const address = String(x.customer?.direccion || "").trim();
                  const active = !isClosedStatus(x.estado);
                  return (
                    <tr
                      key={x.pedidoId}
                      className={`transition-colors hover:bg-slate-50/80 ${active ? "bg-amber-50/20" : ""}`}
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${motoToneClass(x.estado)}`}>
                            <DeliveryMotoIcon className="h-4 w-4" />
                          </span>
                          <span className="font-semibold text-slate-900">{x.codigo}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className={`font-medium ${x.customer?.nombre ? "text-slate-800" : "italic text-slate-400"}`}>
                          {x.customer?.nombre || "Cliente Eventual"}
                        </p>
                        {(phone || address) && (
                          <p className="mt-0.5 max-w-[260px] truncate text-xs text-slate-400">
                            {phone ? phone : ""}
                            {phone && address ? " · " : ""}
                            {address ? address : ""}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass(x.estado)}`}>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-75" />}
                          {x.estado || "En curso"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {formatCurrency(x.total, currencySymbol)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                        <p className="text-xs font-medium text-slate-700">{dt.date}</p>
                        <p className="text-[11px] text-slate-400">{dt.time}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <DeliveryRowActions
                          row={x}
                          isCajeroOrAdmin={isCajeroOrAdmin}
                          actionBusy={actionBusy}
                          onViewSaved={onViewSaved}
                          onEditSaved={onEditSaved}
                          onSendWhatsapp={onSendWhatsapp}
                          onOpenCancelPin={onOpenCancelPin}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Vista Tarjetas: Banner superior con moto transparente + cuerpo uniforme + acciones abajo */
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pagedRows.map((x) => {
              const dt = formatDateTime(x.createdAt);
              const phone = String(x.customer?.telefono || "").trim();
              const address = String(x.customer?.direccion || "").trim();
              const active = !isClosedStatus(x.estado);
              return (
                <article
                  key={x.pedidoId}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all hover:border-indigo-200 hover:shadow-md"
                >
                  {/* Cabecera visual con moto de delivery */}
                  <div>
                    <div className={`relative flex items-center justify-between bg-gradient-to-br px-4 pt-3.5 pb-3 ${cardBannerGradient(x.estado)}`}>
                      <div className="z-10 flex flex-col gap-1.5">
                        <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusClass(x.estado)}`}>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-75" />}
                          {x.estado || "En curso"}
                        </span>
                        <div>
                          <p className="text-base font-bold tracking-tight text-slate-900">{x.codigo}</p>
                          <p className="text-[11px] tabular-nums text-slate-500">
                            {dt.date} · {dt.time}
                          </p>
                        </div>
                      </div>
                      <img
                        src="./delivery-moto.png"
                        alt="Moto delivery"
                        loading="lazy"
                        className="h-20 w-auto shrink-0 select-none object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>

                    {/* Datos del cliente con altura uniforme */}
                    <div className="px-4 pt-3.5 pb-1">
                      <div className="min-h-[72px] space-y-1.5 rounded-xl bg-slate-50/80 px-3 py-2.5 text-xs">
                        <p className={`truncate font-semibold ${x.customer?.nombre ? "text-slate-800" : "italic text-slate-400"}`}>
                          {x.customer?.nombre || "Cliente Eventual"}
                        </p>
                        {phone ? (
                          <p className="inline-flex items-center gap-1.5 text-slate-600 tabular-nums">
                            <Phone className="h-3 w-3 text-slate-400" />
                            <span>{phone}</span>
                          </p>
                        ) : null}
                        {address ? (
                          <p className="flex items-start gap-1.5 text-slate-500 line-clamp-1">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                            <span>{address}</span>
                          </p>
                        ) : (
                          !phone && <p className="text-[11px] text-slate-400">Sin dirección ni teléfono registrado</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pie: Total + Acciones */}
                  <div className="mt-2 flex items-center justify-between px-4 pb-3.5 pt-2.5">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Total</p>
                      <p className="text-base font-bold tabular-nums text-slate-900">
                        {formatCurrency(x.total, currencySymbol)}
                      </p>
                    </div>
                    <DeliveryRowActions
                      row={x}
                      isCajeroOrAdmin={isCajeroOrAdmin}
                      actionBusy={actionBusy}
                      onViewSaved={onViewSaved}
                      onEditSaved={onEditSaved}
                      onSendWhatsapp={onSendWhatsapp}
                      onOpenCancelPin={onOpenCancelPin}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Paginación limpia */}
        {!listLoading && totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500 tabular-nums">
              Página <span className="font-semibold text-slate-700">{safePage}</span> de{" "}
              <span className="font-semibold text-slate-700">{totalPages}</span>
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                Siguiente
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {cancelDeliveryPin.open && (
        <CancelPedidoPinModal
          open
          onClose={onCloseCancelPin}
          loading={actionBusy}
          title="Cancelar pedido delivery"
          message={
            cancelDeliveryPin.row
              ? `Pedido ${cancelDeliveryPin.row.codigo || cancelDeliveryPin.row.pedidoId}. Ingresa el PIN de autorización.`
              : "Ingresa el PIN de autorización."
          }
          onConfirm={onConfirmCancelPin}
        />
      )}
    </>
  );
}
