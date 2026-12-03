import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Sparkles, ArrowRight } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { SessionLoader } from "../components/SessionLoader";
import { useAppLogo } from "../hooks/useAppLogo";
import { useAppName } from "../hooks/useAppName";

const PREVIEW_FRAMES = [
  {
    sales: "C$ 45,820.00",
    growth: "+14.2%",
    bars: [42, 68, 50, 100, 75],
    activeBar: 3,
    order: "Pedido #1042",
    table: "Mesa 2 · Salón",
    status: "En cocina",
    statusTone: "bg-amber-50 text-amber-700",
    items: [
      { name: "1x Hamburguesa", price: "C$ 180" },
      { name: "1x Té Helado", price: "C$ 40" },
    ],
    total: "C$ 220.00",
  },
  {
    sales: "C$ 46,170.00",
    growth: "+15.1%",
    bars: [55, 82, 64, 88, 100],
    activeBar: 4,
    order: "Pedido #1043",
    table: "Mesa 5 · Terraza",
    status: "Listo",
    statusTone: "bg-emerald-50 text-emerald-700",
    items: [
      { name: "2x Tacos Al Pastor", price: "C$ 260" },
      { name: "2x Limonada", price: "C$ 90" },
    ],
    total: "C$ 350.00",
  },
  {
    sales: "C$ 46,480.00",
    growth: "+16.4%",
    bars: [48, 95, 72, 62, 84],
    activeBar: 1,
    order: "Pedido #1044",
    table: "Barra 1 · Barra",
    status: "En cocina",
    statusTone: "bg-amber-50 text-amber-700",
    items: [
      { name: "1x Alitas BBQ", price: "C$ 240" },
      { name: "1x Cerveza", price: "C$ 70" },
    ],
    total: "C$ 310.00",
  },
];

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, sessionLoading, login } = useAuth();
  const logoUrl = useAppLogo();
  const appName = useAppName();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setPreviewIdx((prev) => (prev + 1) % PREVIEW_FRAMES.length);
    }, 3200);
    return () => clearInterval(id);
  }, []);

  const preview = PREVIEW_FRAMES[previewIdx];

  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);

  useEffect(() => {
    if (!loading && user) navigate(location.state?.from?.pathname || "/app", { replace: true });
  }, [user, loading, navigate, location.state?.from?.pathname]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const startedAt = performance.now();
    let result = "correcto";
    try {
      await login(form.username.trim(), form.password);
    } catch (e) {
      if (e?.status === 401) {
        result = "rechazado";
        setError("Usuario o contraseña incorrectos, o la cuenta está desactivada.");
      } else if (e?.code === "NETWORK_ERROR") {
        result = "sin-conexion";
        setError(navigator.onLine === false
          ? "Sin conexión. Volvé a conectarte a la red del restaurante e intentá de nuevo."
          : "No se pudo conectar con el servidor del restaurante. Verificá que esté en ejecución.");
      } else if (e?.status === 429 || e?.status >= 500) {
        result = "servidor";
        setError("El servidor está ocupado o no está disponible. Intentá de nuevo en unos segundos.");
      } else {
        result = e?.code === "TIMEOUT" ? "tiempo-agotado" : "otro";
        setError(e?.message || "No se pudo iniciar sesión.");
      }
    } finally {
      window.electronAPI?.recordLoginResult?.(result, performance.now() - startedAt);
    }
  };

  if (sessionLoading) return <SessionLoader message="Iniciando sesión..." />;
  if (loading) return <SessionLoader message="Verificando sesión..." />;

  return (
    <div className="min-h-screen w-full bg-white lg:grid lg:grid-cols-2">
      {/* Panel Izquierdo: Marca y vista previa POS sobre lienzo oscuro elegante */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(79,70,229,0.32),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(16,185,129,0.16),_transparent_55%)]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:24px_24px]"
          aria-hidden
        />

        {/* Marca arriba */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            <img src={logoUrl} alt={`${appName} logo`} className="h-7 w-7 object-contain" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white">{appName}</p>
            <p className="text-[11px] font-medium text-slate-400">Punto de Venta</p>
          </div>
        </div>

        {/* Contenido central: Titular + Composición POS limpia sin textos cortados */}
        <div className="relative z-10 my-auto max-w-lg space-y-8 py-8">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Diseñado para operar a la velocidad de tu servicio.
          </h2>

          <div className="relative flex items-center gap-4">
            <div
              className="pointer-events-none absolute -inset-6 rounded-full bg-indigo-500/20 blur-3xl"
              aria-hidden
            />
            {/* Tarjeta de métricas */}
            <div className="relative w-52 shrink-0 rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl shadow-black/30 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Ventas hoy</p>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 transition-all duration-500">
                  {preview.growth}
                </span>
              </div>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-white transition-all duration-500">
                {preview.sales}
              </p>
              <div className="mt-3 flex h-12 items-end gap-1.5">
                {preview.bars.map((heightPct, idx) => (
                  <div
                    key={idx}
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t transition-all duration-700 ease-out ${
                      idx === preview.activeBar ? "bg-indigo-500" : "bg-indigo-400/35"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Ticket POS limpio */}
            <div className="relative w-56 shrink-0 rounded-2xl bg-white p-4 text-slate-900 shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <p className="text-xs font-bold text-slate-900 transition-all duration-300">{preview.order}</p>
                  <p className="text-[10px] text-slate-400 transition-all duration-300">{preview.table}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors duration-500 ${preview.statusTone}`}
                >
                  {preview.status}
                </span>
              </div>
              <div className="mt-2.5 space-y-1.5 text-[11px]">
                {preview.items.map((item) => (
                  <div key={item.name} className="flex justify-between text-slate-600">
                    <span>{item.name}</span>
                    <span className="tabular-nums font-medium">{item.price}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                  <span>Total</span>
                  <span className="tabular-nums text-indigo-600">{preview.total}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pie del panel izquierdo */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-400">
          <span>Sencillo · Veloz · Confiable</span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Sistema operativo
          </span>
        </div>
      </section>

      {/* Panel Derecho: Formulario limpio sobre blanco puro */}
      <section className="flex min-h-screen flex-col justify-between bg-white px-6 py-10 sm:px-12 lg:p-10 xl:p-14">
        <div className="mx-auto my-auto w-full max-w-sm">
          {/* Logo visible solo en pantallas pequeñas donde se oculta el panel izquierdo */}
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <img src={logoUrl} alt={`${appName} logo`} className="h-9 w-9 rounded-xl object-contain" />
            <span className="text-lg font-bold tracking-tight text-slate-900">{appName}</span>
          </div>

          <div className="mb-7">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Iniciar sesión</h1>
            <p className="mt-1.5 text-sm text-slate-500">Accede al panel administrativo</p>
          </div>

          {import.meta.env.VITE_STATIC_MODE === "true" && (
            <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-3 text-xs font-medium text-emerald-700">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Modo estático activo: puedes entrar con cualquier credencial.</span>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3">
              <p className="text-xs font-semibold text-rose-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="group">
              <label
                htmlFor="login-username"
                className="mb-1 block text-xs font-semibold text-slate-500 transition-colors group-focus-within:text-indigo-600"
              >
                Usuario
              </label>
              <input
                id="login-username"
                type="text"
                placeholder="ej. admin"
                value={form.username}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                required
                autoFocus
                className="h-11 w-full rounded-none border-0 border-b border-slate-300/80 bg-transparent px-0 text-sm font-medium text-slate-900 placeholder:text-slate-400/80 outline-none transition-colors hover:border-slate-400 focus:border-b-2 focus:border-indigo-600 [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_#ffffff]"
              />
            </div>

            <div className="group">
              <label
                htmlFor="login-password"
                className="mb-1 block text-xs font-semibold text-slate-500 transition-colors group-focus-within:text-indigo-600"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                  className="h-11 w-full rounded-none border-0 border-b border-slate-300/80 bg-transparent pl-0 pr-9 text-sm font-medium text-slate-900 placeholder:text-slate-400/80 outline-none transition-colors hover:border-slate-400 focus:border-b-2 focus:border-indigo-600 [&:-webkit-autofill]:shadow-[inset_0_0_0px_1000px_#ffffff]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-0 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="group mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-6 text-sm font-semibold text-white transition-all hover:bg-indigo-600 active:scale-[0.99] cursor-pointer"
            >
              <span>Entrar al sistema</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>
        </div>

        <div className="pt-5 text-center">
          <a
            href="https://www.cowib.es"
            target="_blank"
            rel="noopener noreferrer"
            className="font-serif text-xs font-bold italic tracking-[0.18em] text-slate-900 transition-colors hover:text-indigo-600"
          >
            COWIB TECH LLC
          </a>
        </div>
      </section>
    </div>
  );
}
