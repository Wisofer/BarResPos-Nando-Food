import { Modal } from "../../../../components/ui/Modal.jsx";
import { formatCurrency } from "../../utils/currency.js";
import { tableHorizontalScrollClass } from "../../utils/modalResponsiveClasses.js";
import { reporteFilaMontoDesgloseProducto, reporteFilaNombreCategoria, reporteFilaNombreProductoDesglose } from "../../utils/reportUtils.js";

export function CategoriaProductosModal({ open, onClose, loading, categoria, productos = [] }) {
  const title = categoria
    ? `Productos: ${reporteFilaNombreCategoria(categoria)}`
    : "Productos por categoría";
  return (
    <Modal open={open} onClose={onClose} title={title} size="xl">
      {loading ? (
        <p className="text-sm text-slate-500">Cargando productos...</p>
      ) : (
        <div className={tableHorizontalScrollClass}>
          <table className="min-w-full text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Producto</th>
                <th className="px-4 py-2.5">Cantidad</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {productos.length ? (
                productos.map((x, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3 font-medium text-slate-900">{reporteFilaNombreProductoDesglose(x)}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">{x.cantidad ?? x.Cantidad ?? 0}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{formatCurrency(reporteFilaMontoDesgloseProducto(x))}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                    Sin datos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
