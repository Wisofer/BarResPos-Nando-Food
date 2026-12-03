import { useState } from "react";
import { Pencil, History, Trash2, UtensilsCrossed } from "lucide-react";
import { formatCurrency } from "../../utils/currency.js";
import { getProductImageUrl } from "../../utils/productImage.js";
import { productoTieneOpcionesVisibles, normalizeOpcionesGrupos } from "../../utils/productoOpciones.js";

/**
 * Tarjeta de producto estilo e-commerce limpio: imagen edge-to-edge, categoría, nombre y precio.
 */
export function ProductCard({ product, currencySymbol, openEdit, openProductHistory, setConfirmAction, readOnly = false }) {
  const p = product;
  const [imgFailed, setImgFailed] = useState(false);
  const stock = Number(p.stock || 0);
  const min = Number(p.stockMinimo || 0);
  const lowStock = Boolean(p.controlarStock) && min > 0 && stock <= min;
  const criticalStock = Boolean(p.controlarStock) && min > 0 && stock <= min * 0.5;
  const img = getProductImageUrl(p);
  const categoriaLabel = String(
    p.categoriaProducto?.nombre ?? p.categoriaProducto ?? p.categoriaNombre ?? p.categoria ?? p.Categoria ?? "Sin categoría"
  );

  const basePrice = Number(p.precioVenta ?? p.precio ?? 0);
  const tieneOpcionesConPrecio =
    productoTieneOpcionesVisibles(p) &&
    (basePrice === 0 ||
      normalizeOpcionesGrupos(p).some((g) => {
        const opts = g?.opciones ?? g?.Opciones ?? [];
        return opts.some(
          (o) => o?.activo !== false && o?.Activo !== false && Number(o?.precioAdicional ?? o?.PrecioAdicional ?? 0) > 0
        );
      }));

  const stockBadgeClass = criticalStock
    ? "bg-rose-500 text-white"
    : lowStock
      ? "bg-amber-500 text-white"
      : "bg-white/95 text-slate-700 ring-1 ring-slate-200/80";

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md ${
        p.activo === false ? "opacity-55" : ""
      }`}
    >
      {/* Imagen edge-to-edge arriba */}
      <div className="relative flex h-36 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-50/75 via-slate-50 to-slate-100 sm:h-40">
        {img && !imgFailed ? (
          <img
            src={img}
            alt={p.nombre || "Producto"}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={() => setImgFailed(true)}
            loading="lazy"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 text-indigo-300 shadow-sm ring-1 ring-indigo-100/70">
            <UtensilsCrossed className="h-6 w-6" strokeWidth={1.6} />
          </div>
        )}

        {/* Badge de stock solo si controla stock */}
        {p.controlarStock && (
          <span
            className={`absolute left-2.5 top-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur-sm tabular-nums ${stockBadgeClass}`}
          >
            {criticalStock ? `Crítico: ${stock}` : lowStock ? `Bajo: ${stock}` : `Stock: ${stock}`}
          </span>
        )}

        {/* Píldora flotante de acciones sobre la esquina de la imagen */}
        {!readOnly && (
          <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-0.5 rounded-xl bg-white/95 p-1 shadow-md ring-1 ring-slate-200/80 backdrop-blur-sm transition-all duration-200 lg:opacity-0 lg:translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-y-0">
            <button
              type="button"
              onClick={() => openEdit(p.id)}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
              title="Editar"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openProductHistory(p)}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
              title="Historial"
            >
              <History className="h-3.5 w-3.5" />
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
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              title="Eliminar"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Información limpia: Categoría -> Nombre -> Precio */}
      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div className="space-y-0.5">
          <p className="truncate text-[11px] font-medium text-slate-400">{categoriaLabel}</p>
          <p
            className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 transition-colors group-hover:text-indigo-600"
            title={p.nombre}
          >
            {p.nombre || "Producto"}
          </p>
          {p.talla && (
            <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
              Talla: {p.talla}
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-center">
          {tieneOpcionesConPrecio ? (
            <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              Varios precios
            </span>
          ) : (
            <p className="text-base font-extrabold tabular-nums text-slate-900">
              {formatCurrency(basePrice, currencySymbol)}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

