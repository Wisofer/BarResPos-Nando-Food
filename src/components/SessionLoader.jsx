import { useAppLogo } from "../hooks/useAppLogo";
import { useAppName } from "../hooks/useAppName";

export function SessionLoader({ message = "Cargando..." }) {
  const logoUrl = useAppLogo();
  const appName = useAppName();

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-slate-950 px-6 py-10 text-white select-none">
      {/* Fondo ambiental sutil a juego con el panel de marca */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(79,70,229,0.28),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(16,185,129,0.14),_transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:24px_24px]"
        aria-hidden
      />

      <div aria-hidden />

      {/* Bloque central minimalista sin tarjeta ni anillo giratorio */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          <div className="pointer-events-none absolute -inset-4 rounded-full bg-indigo-500/25 blur-2xl animate-pulse" aria-hidden />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white p-3 shadow-2xl shadow-indigo-500/20">
            <img src={logoUrl} alt={`${appName} logo`} className="h-10 w-10 object-contain" />
          </div>
        </div>

        <h2 className="mt-6 text-xl font-bold tracking-tight text-white">{appName}</h2>

        {/* Barra de precisión de 2px estilo Linear / Vercel */}
        <div className="mt-5 h-[2px] w-44 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-indigo-500 via-indigo-400 to-emerald-400 animate-[loader-slide_1.5s_ease-in-out_infinite]" />
        </div>

        <p className="mt-3.5 text-xs font-medium tracking-wide text-slate-400">{message}</p>
      </div>

      <p className="relative z-10 font-serif text-[11px] font-bold italic tracking-[0.18em] text-slate-500">
        COWIB TECH LLC
      </p>
    </div>
  );
}
