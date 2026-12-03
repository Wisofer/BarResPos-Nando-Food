import { ArrowRight } from "lucide-react";
import { reportCards } from "../../utils/reportUtils.js";

export function ReportCatalog({ setActiveReport }) {
  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        Elige un informe, aplica fechas y exporta a Excel cuando lo necesites.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reportCards.map((card) => {
          const Icon = card.icon;
          const [iconBgClass, iconTextClass] = card.color.split(/\s+/);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveReport(card.id)}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <div className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${iconBgClass} shadow-sm transition-transform duration-200 group-hover:scale-105`}>
                <Icon className={`h-6 w-6 ${iconTextClass}`} />
              </div>
              <h3 className="text-base font-semibold tracking-tight text-slate-900 group-hover:text-indigo-700 transition-colors">{card.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{card.description}</p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 opacity-90 transition-all duration-200 group-hover:opacity-100 group-hover:gap-2">
                <span>{card.button}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
