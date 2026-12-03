import { TablesMesaCard } from "./TablesMesaCard.jsx";

export function TablesMesasZonesGrid({
  zones,
  cajaAbierta,
  isAdmin,
  tableIllustration,
  activeTableMenu,
  setActiveTableMenu,
  onOpenPos,
  onOpenEdit,
  onRequestDelete,
}) {
  if (zones.length === 0) {
    return <p className="text-sm text-slate-500">No hay mesas registradas.</p>;
  }

  return (
    <div className="space-y-4">
      {zones.map((zone) => (
        <div key={zone.name}>
          <div className="mb-3 flex items-center justify-between border-b border-slate-200/80 pb-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{zone.name}</h3>
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
              {zone.items.length} {zone.items.length === 1 ? "mesa" : "mesas"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {zone.items.map((table) => (
              <TablesMesaCard
                key={table.id}
                table={table}
                cajaAbierta={cajaAbierta}
                isAdmin={isAdmin}
                tableIllustration={tableIllustration}
                activeTableMenu={activeTableMenu}
                setActiveTableMenu={setActiveTableMenu}
                onOpenPos={onOpenPos}
                onOpenEdit={onOpenEdit}
                onRequestDelete={onRequestDelete}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
