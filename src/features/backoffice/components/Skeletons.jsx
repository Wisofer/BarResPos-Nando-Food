import { cn } from "../../../utils/cn.js";

function pulse(className) {
  return `animate-pulse rounded-lg bg-slate-200/75 ${className}`;
}

export function StatCardsSkeleton() {
  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-5">
          <div className="flex items-start justify-between gap-2">
            <div className={pulse("h-3 w-24")} />
            <div className={pulse("h-9 w-9 rounded-full")} />
          </div>
          <div className={pulse("mt-3 h-7 w-28")} />
          <div className={pulse("mt-2 h-3 w-32")} />
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 6 }) {
  return (
    <div className="w-full min-w-0 rounded-2xl border border-slate-200/90 bg-white p-6">
      <div className={pulse("mb-4 h-5 w-48")} />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
            <div className={pulse("h-4 w-1/3")} />
            <div className={pulse("h-4 w-1/4")} />
            <div className={pulse("h-4 w-16")} />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Contenedor del área principal del backoffice.
 * `maxWidth`: alinear con la vista real (fluid = todo el ancho del panel; 7xl = dashboard; 3xl = caja).
 */
export function BackofficePageShell({ children, className, maxWidth = "full" }) {
  const widthCl =
    maxWidth === "7xl"
      ? "mx-auto max-w-7xl"
      : maxWidth === "5xl"
        ? "mx-auto max-w-5xl"
        : maxWidth === "4xl"
          ? "mx-auto max-w-4xl"
          : maxWidth === "3xl"
            ? "mx-auto max-w-3xl"
            : "max-w-full";
  return <div className={cn("w-full min-w-0", widthCl, className)}>{children}</div>;
}

/** Lista única (carga inicial de vistas sin tarjetas KPI). */
export function BackofficeListSkeletonLoading({ rows = 6, maxWidth = "full" }) {
  return (
    <BackofficePageShell maxWidth={maxWidth}>
      <ListSkeleton rows={rows} />
    </BackofficePageShell>
  );
}

/** KPIs + lista (fallback genérico). */
export function BackofficeStatCardsListSkeleton({ listRows = 4, maxWidth = "full" }) {
  return (
    <BackofficePageShell maxWidth={maxWidth} className="space-y-4">
      <StatCardsSkeleton />
      <ListSkeleton rows={listRows} />
    </BackofficePageShell>
  );
}

/** Skeleton específico para Dashboard: 4 KPIs + Gráfica/Anillo + 2 paneles inferiores. */
export function DashboardSkeleton() {
  return (
    <BackofficePageShell maxWidth="7xl" className="space-y-5">
      <StatCardsSkeleton />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="space-y-2">
              <div className={pulse("h-3 w-32")} />
              <div className={pulse("h-5 w-44")} />
            </div>
            <div className="flex gap-2">
              <div className={pulse("h-7 w-24 rounded-full")} />
              <div className={pulse("h-7 w-24 rounded-full")} />
            </div>
          </div>
          <div className={pulse("h-60 w-full rounded-xl")} />
        </div>
        <div className="flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 lg:col-span-4">
          <div className="w-full space-y-2">
            <div className={pulse("h-3 w-28")} />
            <div className={pulse("h-5 w-40")} />
          </div>
          <div className={pulse("my-4 h-44 w-44 rounded-full")} />
          <div className="w-full space-y-2">
            <div className={pulse("h-10 w-full rounded-xl")} />
            <div className={pulse("h-10 w-full rounded-xl")} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-44 rounded-2xl border border-slate-200/90 bg-white p-5">
          <div className={pulse("h-4 w-40")} />
          <div className={pulse("mt-4 h-24 w-full rounded-xl")} />
        </div>
        <div className="h-44 rounded-2xl border border-slate-200/90 bg-white p-5">
          <div className={pulse("h-4 w-44")} />
          <div className={pulse("mt-4 h-24 w-full rounded-xl")} />
        </div>
      </div>
    </BackofficePageShell>
  );
}

/** Skeleton específico para Mesas: barra de estado + zonas en grilla de 5 columnas. */
export function MesasGridSkeleton() {
  return (
    <BackofficePageShell maxWidth="full" className="space-y-4">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className={pulse("h-5 w-20")} />
            <div className={pulse("h-6 w-20 rounded-full")} />
            <div className={pulse("h-6 w-24 rounded-full")} />
            <div className={pulse("h-6 w-24 rounded-full")} />
          </div>
          <div className="flex items-center gap-2">
            <div className={pulse("h-9 w-36 rounded-xl")} />
            <div className={pulse("h-9 w-28 rounded-xl")} />
            <div className={pulse("h-9 w-28 rounded-xl")} />
          </div>
        </div>
        <div className="mt-4 space-y-5">
          {[1, 2].map((zone) => (
            <div key={zone} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className={pulse("h-4 w-24")} />
                <div className={pulse("h-5 w-16 rounded-full")} />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200/80 bg-white p-3">
                    <div className={pulse("h-3.5 w-16")} />
                    <div className={pulse("mt-1.5 h-2.5 w-10")} />
                    <div className={pulse("mx-auto my-3 h-14 w-16 rounded-xl")} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </BackofficePageShell>
  );
}

/** Skeleton específico para Productos: toolbar + pills + grilla de tarjetas con imagen. */
export function ProductsGridSkeleton() {
  return (
    <BackofficePageShell maxWidth="full" className="space-y-4">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={pulse("h-10 w-full max-w-md rounded-xl")} />
          <div className="flex items-center gap-2">
            <div className={pulse("h-9 w-24 rounded-xl")} />
            <div className={pulse("h-9 w-24 rounded-xl")} />
            <div className={pulse("h-9 w-32 rounded-xl")} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className={pulse("h-7 w-20 rounded-full")} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
            <div className={pulse("h-36 w-full rounded-none")} />
            <div className="space-y-2 p-3.5">
              <div className={pulse("h-3 w-16")} />
              <div className={pulse("h-4 w-3/4")} />
              <div className={pulse("h-4 w-20")} />
            </div>
          </div>
        ))}
      </div>
    </BackofficePageShell>
  );
}

/** Skeleton unificado para vistas de tabla (Pedidos, Delivery, Usuarios, Categorías, etc.). */
export function TablePageSkeleton({ showKpis = false, kpiCount = 4, rows = 6, maxWidth = "full" }) {
  return (
    <BackofficePageShell maxWidth={maxWidth} className="space-y-4">
      {showKpis && (
        <div className={`grid grid-cols-2 gap-4 ${kpiCount === 3 ? "sm:grid-cols-3" : "lg:grid-cols-4"}`}>
          {Array.from({ length: kpiCount }).map((_, i) => (
            <div key={i} className="rounded-xl border border-slate-200/90 bg-white p-4">
              <div className={pulse("h-3 w-24")} />
              <div className={pulse("mt-2.5 h-7 w-20")} />
            </div>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex flex-1 items-center gap-2.5">
            <div className={pulse("h-9 w-64 rounded-lg")} />
            <div className={pulse("h-9 w-36 rounded-lg hidden sm:block")} />
          </div>
          <div className={pulse("h-9 w-28 rounded-lg")} />
        </div>
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <div className="grid grid-cols-4 gap-4">
            <div className={pulse("h-3 w-20")} />
            <div className={pulse("h-3 w-24")} />
            <div className={pulse("h-3 w-16")} />
            <div className={pulse("ml-auto h-3 w-16")} />
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="grid grid-cols-4 items-center gap-4 px-5 py-3.5">
              <div className={pulse("h-4 w-32")} />
              <div className={pulse("h-4 w-24")} />
              <div className={pulse("h-5 w-16 rounded-full")} />
              <div className={pulse("ml-auto h-4 w-20")} />
            </div>
          ))}
        </div>
      </div>
    </BackofficePageShell>
  );
}

/** Skeleton específico para Cocina (KDS): barra de filtros + tarjetas de comanda. */
export function KitchenSkeleton() {
  return (
    <BackofficePageShell maxWidth="full" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5">
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={pulse("h-8 w-24 rounded-xl")} />
          ))}
        </div>
        <div className={pulse("h-8 w-28 rounded-xl")} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className={pulse("h-5 w-28")} />
              <div className={pulse("h-5 w-16 rounded-full")} />
            </div>
            <div className="space-y-2">
              <div className={pulse("h-4 w-full")} />
              <div className={pulse("h-4 w-4/5")} />
              <div className={pulse("h-4 w-2/3")} />
            </div>
            <div className={pulse("h-9 w-full rounded-xl")} />
          </div>
        ))}
      </div>
    </BackofficePageShell>
  );
}

/** Skeleton específico para Caja: resumen con anillo central + historial. */
export function CashierSkeleton() {
  return (
    <BackofficePageShell maxWidth="7xl" className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <div className={pulse("h-3 w-24")} />
            <div className={pulse("mt-2.5 h-7 w-28")} />
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center rounded-2xl border border-slate-200/90 bg-white p-6">
        <div className={pulse("h-4 w-36")} />
        <div className={pulse("my-5 h-44 w-44 rounded-full")} />
        <div className="grid w-full max-w-md grid-cols-2 gap-3">
          <div className={pulse("h-12 w-full rounded-xl")} />
          <div className={pulse("h-12 w-full rounded-xl")} />
        </div>
      </div>
    </BackofficePageShell>
  );
}

/** Skeleton específico para Configuraciones: menú lateral de 6 tabs + panel de formulario. */
export function SettingsSkeleton() {
  return (
    <BackofficePageShell maxWidth="5xl" className="pb-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-200/90 bg-white p-3">
              <div className={pulse("h-8 w-8 rounded-lg")} />
              <div className="flex-1 space-y-1.5">
                <div className={pulse("h-3.5 w-28")} />
                <div className={pulse("h-2.5 w-36")} />
              </div>
            </div>
          ))}
        </div>
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className={pulse("h-10 w-10 rounded-xl")} />
              <div className={pulse("h-5 w-44")} />
            </div>
            <div className="space-y-2">
              <div className={pulse("h-3 w-24")} />
              <div className="flex gap-3">
                <div className={pulse("h-10 flex-1 rounded-lg")} />
                <div className={pulse("h-10 w-40 rounded-lg")} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </BackofficePageShell>
  );
}

/** Skeleton de filas de tabla para Reportes mientras carga una pestaña. */
export function ReportsTableSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-slate-100">
      <div className="bg-slate-50/70 px-5 py-3">
        <div className="grid grid-cols-5 gap-4">
          <div className={pulse("h-3 w-20")} />
          <div className={pulse("h-3 w-24")} />
          <div className={pulse("h-3 w-16")} />
          <div className={pulse("h-3 w-16")} />
          <div className={pulse("ml-auto h-3 w-16")} />
        </div>
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid grid-cols-5 items-center gap-4 px-5 py-3.5">
          <div className={pulse("h-4 w-28")} />
          <div className={pulse("h-4 w-20")} />
          <div className={pulse("h-5 w-16 rounded-full")} />
          <div className={pulse("h-4 w-16")} />
          <div className={pulse("ml-auto h-4 w-20")} />
        </div>
      ))}
    </div>
  );
}
