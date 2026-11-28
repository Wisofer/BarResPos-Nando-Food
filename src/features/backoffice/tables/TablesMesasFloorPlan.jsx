import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { FloorMesaNode } from "./FloorMesaNode.jsx";
import {
  buildPlanoPositionsWithDefaults,
  clampPlanoMesaScale,
  MESA_PLANO_BASE_H,
  MESA_PLANO_BASE_W,
  readMesaPlanoPositions,
  writeMesaPlanoPositions,
} from "../utils/mesaPlanoLayout.js";

export function TablesMesasFloorPlan({
  tables,
  cajaAbierta,
  isAdmin,
  tableIllustration,
  activeTableMenu,
  setActiveTableMenu,
  onOpenPos,
  onOpenEdit,
  onRequestDelete,
  isFullscreen = false,
  isEditingPlano = false,
  onRegisterReorganizar,
  onPositionsChange,
}) {
  const [positions, setPositions] = useState(() => readMesaPlanoPositions());
  const [selectedMesaId, setSelectedMesaId] = useState(null);
  const tableIdsKey = useMemo(() => [...tables.map((t) => t.id)].sort().join(","), [tables]);
  const tablesRef = useRef(tables);

  useLayoutEffect(() => {
    tablesRef.current = tables;
  });

  useEffect(() => {
    setPositions((prev) => {
      const merged = buildPlanoPositionsWithDefaults(tablesRef.current, prev);
      writeMesaPlanoPositions(merged);
      if (typeof onPositionsChange === "function") {
        onPositionsChange(merged);
      }
      return merged;
    });
  }, [tableIdsKey, onPositionsChange]);

  // Registra la función reorganizar para que el padre (TablesView) pueda llamarla desde la barra superior
  useEffect(() => {
    if (typeof onRegisterReorganizar === "function") {
      onRegisterReorganizar(() => {
        const fresh = buildPlanoPositionsWithDefaults(tablesRef.current, {});
        writeMesaPlanoPositions(fresh);
        setPositions(fresh);
        if (typeof onPositionsChange === "function") {
          onPositionsChange(fresh);
        }
      });
    }
  }, [onRegisterReorganizar, onPositionsChange]);

  const onDragStop = useCallback((mesaId, x, y) => {
    const id = String(mesaId);
    setPositions((prev) => {
      const cur = prev[id] ?? { x: 0, y: 0, s: 1 };
      const next = { ...prev, [id]: { ...cur, x, y } };
      writeMesaPlanoPositions(next);
      if (typeof onPositionsChange === "function") {
        onPositionsChange(next);
      }
      return next;
    });
  }, [onPositionsChange]);

  const onScaleCommit = useCallback((mesaId, s) => {
    const id = String(mesaId);
    setPositions((prev) => {
      const cur = prev[id] ?? { x: 0, y: 0, s: 1 };
      const next = { ...prev, [id]: { ...cur, s: clampPlanoMesaScale(s) } };
      writeMesaPlanoPositions(next);
      if (typeof onPositionsChange === "function") {
        onPositionsChange(next);
      }
      return next;
    });
  }, [onPositionsChange]);

  const planContentSize = useMemo(() => {
    const pad = 48;
    let maxX = MESA_PLANO_BASE_W + pad;
    let maxY = MESA_PLANO_BASE_H + pad;
    for (const t of tables) {
      const id = String(t.id);
      const p = positions[id];
      const s = p ? clampPlanoMesaScale(p.s) : 1;
      const px = p && Number.isFinite(p.x) ? p.x : 0;
      const py = p && Number.isFinite(p.y) ? p.y : 0;
      maxX = Math.max(maxX, px + MESA_PLANO_BASE_W * s + pad);
      maxY = Math.max(maxY, py + MESA_PLANO_BASE_H * s + pad);
    }
    const defaultW = isFullscreen ? 2400 : 800;
    const defaultH = isFullscreen ? 1400 : 500;
    return { width: Math.max(defaultW, maxX), height: Math.max(defaultH, maxY) };
  }, [tables, positions, isFullscreen]);

  if (tables.length === 0) {
    return <p className="text-sm text-slate-500">No hay mesas registradas.</p>;
  }

  const selectedValid =
    selectedMesaId != null && tables.some((t) => t.id === selectedMesaId) ? selectedMesaId : null;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col relative">
      <div className={`relative w-full flex-1 min-h-[min(42vh,16rem)] overflow-auto overscroll-contain bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[length:24px_24px] bg-slate-50/50 [-webkit-overflow-scrolling:touch] lg:min-h-0 transition-all duration-300 ${
        isFullscreen ? "border-0 rounded-none shadow-none" : "rounded-2xl border border-slate-200/80 shadow-inner"
      }`}>

        {!cajaAbierta && (
          <>
            <div className="pointer-events-none absolute inset-0 z-40 bg-slate-950/[0.02] backdrop-blur-[1px]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white/90 backdrop-blur-md px-4 py-2.5 rounded-xl border border-slate-200/50 shadow-lg flex items-center gap-2 pointer-events-none">
              <Lock className="h-4 w-4 text-slate-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-700">Plano Asegurado (Caja Cerrada)</span>
            </div>
          </>
        )}
        <div
          className="relative"
          style={{
            width: `max(100%, ${planContentSize.width}px)`,
            height: `max(100%, ${planContentSize.height}px)`,
          }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedMesaId(null);
          }}
        >
          {tables.map((table) => {
            const id = String(table.id);
            const pos = positions[id] ?? { x: 0, y: 0, s: 1 };
            return (
              <FloorMesaNode
                key={table.id}
                table={table}
                position={pos}
                selected={selectedValid === table.id}
                onSelect={setSelectedMesaId}
                onScaleCommit={onScaleCommit}
                cajaAbierta={cajaAbierta}
                isAdmin={isAdmin}
                tableIllustration={tableIllustration}
                activeTableMenu={activeTableMenu}
                setActiveTableMenu={setActiveTableMenu}
                onOpenPos={onOpenPos}
                onOpenEdit={onOpenEdit}
                onRequestDelete={onRequestDelete}
                onDragStop={onDragStop}
                isEditing={isEditingPlano}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

