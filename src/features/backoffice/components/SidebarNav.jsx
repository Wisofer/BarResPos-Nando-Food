import { useMemo } from "react";
import { LogOut } from "lucide-react";
import { useAppLogo } from "../../../hooks/useAppLogo";
import { useAppName } from "../../../hooks/useAppName";
import { NAV_ITEMS } from "../constants.js";

export function SidebarNav({
  collapsed,
  activeView,
  onChangeView,
  onLogout,
  sessionLoading,
  navItems = NAV_ITEMS,
}) {
  const logoUrl = useAppLogo();
  const appName = useAppName();

  const groupedItems = useMemo(() => {
    const groups = [];
    const byName = new Map();
    for (const item of navItems) {
      const groupName = item.group || "General";
      if (!byName.has(groupName)) {
        const entry = { name: groupName, items: [] };
        byName.set(groupName, entry);
        groups.push(entry);
      }
      byName.get(groupName).items.push(item);
    }
    return groups;
  }, [navItems]);

  return (
    <aside className="hidden h-full min-h-0 w-full min-w-0 max-w-full overflow-x-hidden border-r border-slate-200/90 bg-white lg:flex lg:h-screen lg:flex-col transition-all duration-200">
      {/* Cabecera de marca alineada con la altura de la AppBar (56px) */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-slate-100 px-3 ${
          collapsed ? "justify-center" : "gap-2.5 px-4"
        }`}
      >
        <img
          src={logoUrl}
          alt={`${appName} logo`}
          className="h-8 w-8 shrink-0 rounded-lg object-contain border border-slate-100 bg-slate-50/50 p-0.5"
        />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight text-slate-900" title={appName}>
              {appName}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">Punto de Venta</span>
            </div>
          </div>
        )}
      </div>

      {/* Navegación agrupada */}
      <nav className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-3 space-y-4">
        {groupedItems.map((group) => (
          <div key={group.name} className="space-y-0.5">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.name}
              </p>
            )}
            {group.items.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => onChangeView(item.id)}
                  className={`group flex w-full min-w-0 items-center rounded-lg px-2.5 py-2 text-[13px] transition-colors focus:outline-none cursor-pointer ${
                    isActive
                      ? "bg-indigo-50/90 text-indigo-700 font-semibold"
                      : "text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900"
                  } ${collapsed ? "justify-center px-0" : "gap-2.5"}`}
                >
                  <item.icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600"
                    }`}
                    strokeWidth={isActive ? 2.1 : 1.75}
                  />
                  <span className={`min-w-0 truncate text-left ${collapsed ? "hidden" : "inline"}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer fijo */}
      <div className="shrink-0 border-t border-slate-100 p-2.5">
        <button
          type="button"
          onClick={onLogout}
          disabled={sessionLoading}
          title={collapsed ? "Cerrar sesión" : undefined}
          className={`flex w-full min-w-0 items-center rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors disabled:opacity-60 focus:outline-none cursor-pointer ${
            collapsed ? "justify-center px-0" : "gap-2.5"
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.75} />
          <span className={`min-w-0 truncate text-left ${collapsed ? "hidden" : "inline"}`}>
            {sessionLoading ? "Cerrando..." : "Cerrar sesión"}
          </span>
        </button>
      </div>
    </aside>
  );
}
