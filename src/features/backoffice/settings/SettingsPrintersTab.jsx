import { Beer, ChefHat, ClipboardList, Printer, Receipt } from "lucide-react";

const PRINTER_FIELDS = [
  {
    key: "caja",
    label: "Caja / Recibo",
    desc: "Facturas de clientes finales.",
    placeholder: "Ej. POS-80C Caja",
    icon: Receipt,
    iconBg: "bg-blue-50 text-blue-600",
  },
  {
    key: "cocina",
    label: "Cocina",
    desc: "Órdenes para chefs.",
    placeholder: "Ej. POS-80C Cocina",
    icon: ChefHat,
    iconBg: "bg-orange-50 text-orange-600",
  },
  {
    key: "bar",
    label: "Barra (Bebidas)",
    desc: "Órdenes de bebidas, refrescos, alcohol.",
    placeholder: "Ej. POS-80C Barra",
    icon: Beer,
    iconBg: "bg-yellow-50 text-yellow-600",
  },
  {
    key: "comanda",
    label: "Comanda (Mesero)",
    desc: "Pre-cuentas en mesa.",
    placeholder: "Ej. POS-80C Mesero",
    icon: ClipboardList,
    iconBg: "bg-emerald-50 text-emerald-600",
  },
];

export function SettingsPrintersTab({
  impresoraCaja,
  setImpresoraCaja,
  impresoraCocina,
  setImpresoraCocina,
  impresoraBar,
  setImpresoraBar,
  impresoraComanda,
  setImpresoraComanda,
  savePrinters,
  saving,
}) {
  const values = { caja: impresoraCaja, cocina: impresoraCocina, bar: impresoraBar, comanda: impresoraComanda };
  const setters = {
    caja: setImpresoraCaja,
    cocina: setImpresoraCocina,
    bar: setImpresoraBar,
    comanda: setImpresoraComanda,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 p-5">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Printer className="h-5 w-5 text-indigo-600" />
            Impresoras Térmicas (Nativas)
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Ingresa el nombre exacto de la impresora tal como aparece en Windows (Panel de Control).
          </p>
        </div>

        <div className="flex flex-col divide-y divide-slate-100">
          {PRINTER_FIELDS.map((field) => {
            const Icon = field.icon;
            return (
              <div
                key={field.key}
                className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 hover:bg-slate-50/50 transition-colors"
              >
                <div className="sm:w-1/3 flex items-start gap-3">
                  <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${field.iconBg}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-slate-700">{field.label}</label>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5">{field.desc}</p>
                  </div>
                </div>
                <div className="sm:w-2/3">
                  <input
                    type="text"
                    value={values[field.key]}
                    onChange={(e) => setters[field.key](e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 p-5 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            <b>Tip:</b> Si tienes solo una impresora, escribe el mismo nombre en todas las cajas.
          </p>
          <button
            type="button"
            onClick={() => void savePrinters()}
            disabled={saving}
            className="w-full sm:w-auto rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            Guardar
          </button>
        </div>
      </section>
    </div>
  );
}
