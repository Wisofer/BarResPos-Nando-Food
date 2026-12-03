import { useState } from "react";
import { Pencil, History, Trash2, UtensilsCrossed } from "lucide-react";
import { formatCurrency } from "../../utils/currency.js";
import { getProductImageUrl } from "../../utils/productImage.js";
import { productoTieneOpcionesVisibles, normalizeOpcionesGrupos } from "../../utils/productoOpciones.js";

function ProductListRow({ p, currencySymbol, openEdit, openProductHistory, setConfirmAction, readOnly }) {
  const [imgFailed, setImgFailed] = useState(false);
  const stock = Number(p.stock || 0);
  const min = Number(p.stockMinimo || 0);
  const lowStock = Boolean(p.controlarStock) && min > 0 && stock <= min;
  const criticalStock = Boolean(p.controlarStock) && min > 0 && stock <= min * 0.5;
  const img = getProductImageUrl(p);
  const categoriaLabel = String(
    p.categoriaProducto?.nombre ?? p.categoriaProducto ?? p.categoriaNombre ?? p.categoria ?? p.Categoria ?? "Sin categoría",
  );

  const basePrice = Number(p.precioVenta ?? p.precio ?? 0);
  const tieneOpcionesConPrecio =
    productoTieneOpcionesVisibles(p) &&
    (basePrice === 0 ||
      normalizeOpcionesGrupos(p).some((g) => {
        const opts = g?.opciones ?? g?.Opciones ?? [];
        return opts.some((o) => o?.activo !== false && o?.Activo !== false && Number(o?.precioAdicional ?? o?.PrecioAdicional ?? 0) > 0);
      }));

  const stockBadgeClass = criticalStock
    ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/70"
    : lowStock
      ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/70"
      : "bg-slate-100 text-slate-700";

  return (
    <tr className={`group transition-colors hover:bg-slate-50/80 ${p.activo === false ? "opacity-55" : ""}`}>
      <td className="px-5 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200/70 bg-slate-50">
            {img && !imgFailed ? (
              <img
                src={img}
                alt={p.nombre || "Producto"}
                className="h-full w-full object-cover object-center"
                onError={() => setImgFailed(true)}
                loading="lazy"
              />
            ) : (
              <UtensilsCrossed className="h-4 w-4 text-slate-300" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 max-w-[240px] sm:max-w-[340px]">
              {p.nombre || "Producto"}
            </p>
            {(p.codigo || p.talla) && (
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                {p.codigo && <span className="font-mono">{p.codigo}</span>}
                {p.talla && <span>Talla: {p.talla}</span>}
              </div>
            )}
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          {categoriaLabel}
        </span>
      </td>

      <td className="px-4 py-3">
        {p.controlarStock ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${stockBadgeClass}`}>
            {stock}
            {lowStock && <span>{criticalStock ? "· Crítico" : "· Bajo"}</span>}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>

      <td className="px-4 py-3 text-right">
        {tieneOpcionesConPrecio ? (
          <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
            Varios precios
          </span>
        ) : (
          <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(basePrice, currencySymbol)}</span>
        )}
      </td>

      {!readOnly && (
        <td className="px-5 py-3 text-right">
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => openEdit(p.id)}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
              title="Editar"
              aria-label={`Editar ${p.nombre || "producto"}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openProductHistory(p)}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
              title="Historial"
              aria-label={`Historial de ${p.nombre || "producto"}`}
            >
              <History className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setConfirmAction({
                  open: true,
                  type: "product",
                  id: p.id,
                  name: p.nombre || "Producto",
                })
              }
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              title="Eliminar"
              aria-label={`Eliminar ${p.nombre || "producto"}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </td>
      )}
    </tr>
  );
}

export function ProductList({
  products,
  currencySymbol,
  openEdit,
  openProductHistory,
  setConfirmAction,
  readOnly = false,
}) {
  if (products.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white">
        <p className="text-sm text-slate-500">No hay productos disponibles.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
      <div className="w-full overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Producto</th>
              <th className="px-4 py-3 font-semibold">Categoría</th>
              <th className="px-4 py-3 font-semibold">Stock</th>
              <th className="px-4 py-3 font-semibold text-right">Precio</th>
              {!readOnly && <th className="px-5 py-3 font-semibold text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p, i) => (
              <ProductListRow
                key={p.id || i}
                p={p}
                currencySymbol={currencySymbol}
                openEdit={openEdit}
                openProductHistory={openProductHistory}
                setConfirmAction={setConfirmAction}
                readOnly={readOnly}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
