import { Search } from "lucide-react";
import { ListSkeleton } from "../components/Skeletons.jsx";
import { PosInlineOpcionesPanel } from "../components/PosInlineOpcionesPanel.jsx";
import { PosProductCatalogTile } from "../components/PosProductCatalogTile.jsx";

export function DeliveryProductPicker({
  search,
  setSearch,
  isPedidoBloqueado,
  cajaAbierta,
  loading,
  filteredProducts,
  inlineOpcionesPick,
  inlineOpcionesProduct,
  onPickInlineOpcion,
  onCloseInlineOpciones,
  onAddProduct,
  currencySymbol,
  productGridClass,
  opcionTileShell,
}) {
  return (
    <article className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-sm p-4 shadow-lg shadow-slate-200/50">
      <label className="mb-3 flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/10 transition-all">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar producto"
          disabled={isPedidoBloqueado || !cajaAbierta}
          className="w-full bg-transparent text-sm font-semibold text-slate-800 outline-none placeholder:text-slate-400"
        />
      </label>
      <div
        className={
          inlineOpcionesPick && inlineOpcionesProduct
            ? "flex min-h-0 flex-1 flex-col"
            : `min-h-0 flex-1 ${productGridClass}`
        }
      >
        {inlineOpcionesPick && inlineOpcionesProduct ? (
          <PosInlineOpcionesPanel
            product={inlineOpcionesProduct}
            grupoId={inlineOpcionesPick.grupoId}
            opciones={inlineOpcionesPick.opciones}
            onPickOpcion={onPickInlineOpcion}
            onBack={onCloseInlineOpciones}
            currencySymbol={currencySymbol}
            disabled={isPedidoBloqueado || !cajaAbierta}
            gridClassName={`min-h-[220px] flex-1 ${productGridClass}`}
            tileClassName={opcionTileShell}
          />
        ) : loading ? (
          <ListSkeleton rows={8} />
        ) : (
          filteredProducts.map((p) => (
            <PosProductCatalogTile
              key={p.id}
              product={p}
              onClick={() => onAddProduct(p)}
              disabled={isPedidoBloqueado || !cajaAbierta}
            />
          ))
        )}
      </div>
    </article>
  );
}
