import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { backofficeApi } from "../../services/backofficeApi.js";
import {
  INITIAL_CATEGORIES,
  INITIAL_PORCENTAJES,
  INITIAL_RECIPES,
  INITIAL_PRECIOS,
  calculatePorcentajesTable,
  calculatePreciosTable,
  calculateCalculadoraTable,
} from "../../utils/costosData.js";

const STORAGE_KEY = "nando_costos_saas_v4";

function readStoredField(field, validator, fallback) {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (validator(parsed[field])) return parsed[field];
    }
  } catch {
    // Fallback
  }
  return fallback;
}

function normalizeName(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function useCostosState({ notify, onConfigsLoaded }) {
  const [categories, setCategories] = useState(() =>
    readStoredField("categories", Array.isArray, INITIAL_CATEGORIES),
  );
  const [porcentajesRows, setPorcentajesRows] = useState(() =>
    readStoredField("porcentajesRows", Array.isArray, INITIAL_PORCENTAJES),
  );
  const [recipes, setRecipes] = useState(() =>
    readStoredField("recipes", (v) => v && typeof v === "object", INITIAL_RECIPES),
  );
  const [preciosRows, setPreciosRows] = useState(() =>
    readStoredField("preciosRows", Array.isArray, INITIAL_PRECIOS),
  );
  const [salesByRow, setSalesByRow] = useState(() =>
    readStoredField("salesByRow", Boolean, { 3: 900 }),
  );

  const [screen, setScreen] = useState({
    type: "home",
    categoryId: null,
    recipeId: null,
    fromCategoryId: null,
  });

  const [confirmState, setConfirmState] = useState({
    open: false,
    kind: null,
    id: null,
    name: "",
    extraCategoryId: null,
  });

  const [syncStatus, setSyncStatus] = useState("loading");
  const [posProducts, setPosProducts] = useState([]);
  const [importingVentas, setImportingVentas] = useState(false);
  const [applyingPosId, setApplyingPosId] = useState(null);
  const hydratedFromBackendRef = useRef(false);
  const skipNextAutoSaveRef = useRef(true);

  const persistToBackend = useCallback(
    async (payloadObj, { showToast = false } = {}) => {
      setSyncStatus("saving");
      try {
        await backofficeApi.saveCostosEstado(JSON.stringify(payloadObj));
        setSyncStatus("saved");
        if (showToast) notify("Cambios guardados en la base de datos del servidor.", "success");
      } catch (err) {
        console.error("Error guardando costos en backend:", err);
        setSyncStatus("error");
        if (showToast) notify("Guardado localmente (servidor no disponible).", "info");
      }
    },
    [notify],
  );

  useEffect(() => {
    let mounted = true;
    Promise.all([
      backofficeApi.getCostosEstado().catch(() => null),
      backofficeApi.listProductos({ page: 1, pageSize: 200 }).catch(() => null),
      backofficeApi.configuraciones().catch(() => []),
    ]).then(([estadoRes, prodRes, cfgRes]) => {
      if (!mounted) return;
      if (estadoRes === null) {
        // Error al cargar desde SQLite: NO marcar como hidratado para evitar sobreescribir recetas reales con datos demo
        setSyncStatus("error");
      } else {
        if (estadoRes?.inicializado && estadoRes?.datosJson) {
          try {
            const parsed = JSON.parse(estadoRes.datosJson);
            skipNextAutoSaveRef.current = true;
            if (Array.isArray(parsed.categories)) setCategories(parsed.categories);
            if (Array.isArray(parsed.porcentajesRows)) setPorcentajesRows(parsed.porcentajesRows);
            if (parsed.recipes && typeof parsed.recipes === "object") setRecipes(parsed.recipes);
            if (Array.isArray(parsed.preciosRows)) setPreciosRows(parsed.preciosRows);
            if (parsed.salesByRow && typeof parsed.salesByRow === "object") setSalesByRow(parsed.salesByRow);
          } catch (e) {
            console.error("Error parseando CostosEstados desde SQLite:", e);
          }
        }
        hydratedFromBackendRef.current = true;
        setSyncStatus("saved");
      }

      const prodItems = Array.isArray(prodRes?.items) ? prodRes.items : Array.isArray(prodRes) ? prodRes : [];
      setPosProducts(prodItems.filter((p) => p && p.activo !== false));
      onConfigsLoaded?.(cfgRes);
    });
    return () => {
      mounted = false;
    };
  }, [onConfigsLoaded]);

  useEffect(() => {
    const payload = { categories, porcentajesRows, recipes, preciosRows, salesByRow };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
    if (!hydratedFromBackendRef.current) return;
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      void persistToBackend(payload);
    }, 800);
    return () => clearTimeout(timer);
  }, [categories, porcentajesRows, recipes, preciosRows, salesByRow, persistToBackend]);

  const porcentajesInfo = useMemo(() => calculatePorcentajesTable(porcentajesRows), [porcentajesRows]);
  const preciosInfo = useMemo(
    () => calculatePreciosTable(preciosRows, recipes, porcentajesInfo),
    [preciosRows, recipes, porcentajesInfo],
  );
  const calculadoraInfo = useMemo(
    () => calculateCalculadoraTable(preciosInfo, salesByRow),
    [preciosInfo, salesByRow],
  );

  const goHome = () => setScreen({ type: "home", categoryId: null, recipeId: null, fromCategoryId: null });
  const openCategory = (categoryId) =>
    setScreen({ type: "submenu", categoryId, recipeId: null, fromCategoryId: categoryId });
  const openRecipe = (recipeId, fromCategoryId = null) =>
    setScreen({ type: "recipe", categoryId: null, recipeId, fromCategoryId });
  const openTool = (toolId) =>
    setScreen({ type: toolId, categoryId: null, recipeId: null, fromCategoryId: null });

  const handleBackFromRecipe = () => {
    if (screen.fromCategoryId && categories.some((c) => c.id === screen.fromCategoryId)) {
      openCategory(screen.fromCategoryId);
    } else {
      goHome();
    }
  };

  const createNewRecipeInternal = ({ categoryId, name, batchQty = 60, gainPercent = 30 }) => {
    const cleanName = name.trim();
    const sheetCode = cleanName.toUpperCase().slice(0, 18);
    const uniqueId = recipes[sheetCode] ? `${sheetCode}-${Date.now().toString().slice(-3)}` : sheetCode;

    const refRecipe = recipes["H. RES"] || Object.values(recipes)[0];
    const baseWorkers = refRecipe?.workers
      ? refRecipe.workers.map((w) => ({ ...w }))
      : [
          { id: "w-1", name: "Personal / Nómina 1", amount: 0 },
          { id: "w-2", name: "Personal / Nómina 2", amount: 0 },
        ];
    const baseExpenses = refRecipe?.monthlyExpenses
      ? refRecipe.monthlyExpenses.map((e) => ({ ...e }))
      : [
          { id: "exp-1", name: "Gas", amount: 0 },
          { id: "exp-2", name: "Luz / Energía", amount: 0 },
          { id: "exp-3", name: "Agua", amount: 0 },
          { id: "exp-4", name: "Alquiler / Otros", amount: 0 },
        ];

    let targetPctRow = null;
    const emptyPct = porcentajesRows.find((r) => !r.name || r.name.trim() === "");
    if (emptyPct) {
      targetPctRow = emptyPct.row;
      setPorcentajesRows((prev) =>
        prev.map((r) =>
          r.row === targetPctRow
            ? { ...r, name: cleanName.toUpperCase(), days15: Math.round(batchQty / 2), days30: batchQty, autoDouble: true }
            : r,
        ),
      );
    } else {
      targetPctRow = porcentajesRows.reduce((m, r) => Math.max(m, r.row), 0) + 1;
      setPorcentajesRows((prev) => [
        ...prev,
        {
          row: targetPctRow,
          top: targetPctRow,
          name: cleanName.toUpperCase(),
          days15: Math.round(batchQty / 2),
          days30: batchQty,
          autoDouble: true,
        },
      ]);
    }

    const newRecipeObj = {
      id: uniqueId,
      sheetName: uniqueId,
      displayName: cleanName,
      title: `COSTOS Y PRECIO DE VENTA ${cleanName.toUpperCase()}`,
      batchQty,
      batchLinkedToPorcentajes: true,
      porcentajesRow: targetPctRow,
      customMarginPercent: [20, 25, 30].includes(Number(gainPercent)) ? 35 : gainPercent,
      ingredients: Array.from({ length: 8 }, (_, idx) => ({ id: `ing-${idx + 1}`, name: "", unitCost: 0 })),
      workers: baseWorkers,
      monthlyExpenses: baseExpenses,
    };

    setRecipes((prev) => ({ ...prev, [uniqueId]: newRecipeObj }));
    if (categoryId) {
      setCategories((prev) =>
        prev.map((c) => (c.id === categoryId ? { ...c, recipeIds: [...(c.recipeIds || []), uniqueId] } : c)),
      );
    }
    setPreciosRows((prev) => [
      ...prev,
      {
        row: prev.reduce((m, r) => Math.max(m, r.row), 0) + 1,
        name: cleanName.toUpperCase(),
        gainPercent,
        recipeSheet: uniqueId,
        defaultCalculadoraSales: 0,
      },
    ]);
    return uniqueId;
  };

  const handleCreateCategory = ({ name, description, type, initialRecipeName }) => {
    const newCatId = `cat-${Date.now()}`;
    setCategories((prev) => [{ id: newCatId, name, description, type: type || "food", recipeIds: [] }, ...prev]);
    if (initialRecipeName) {
      const createdRecipeId = createNewRecipeInternal({
        categoryId: newCatId,
        name: initialRecipeName,
        batchQty: 60,
        gainPercent: 30,
      });
      openRecipe(createdRecipeId, newCatId);
      notify(`Categoría «${name}» y plato «${initialRecipeName}» creados.`, "success");
    } else {
      notify(`Categoría «${name}» creada correctamente.`, "success");
    }
  };

  const handleUpdateCategory = (catId, changes) => {
    setCategories((prev) => prev.map((c) => (c.id === catId ? { ...c, ...changes } : c)));
    notify("Categoría actualizada.", "success");
  };

  const handleCreateRecipe = ({ categoryId, name, batchQty, gainPercent }) => {
    const newId = createNewRecipeInternal({ categoryId, name, batchQty, gainPercent });
    openRecipe(newId, categoryId);
    notify(`Ficha de costos para «${name}» creada.`, "success");
  };

  const requestDeleteCategory = (catId, catName) =>
    setConfirmState({ open: true, kind: "category", id: catId, name: catName, extraCategoryId: null });
  const requestDeleteRecipe = (recipeId, recipeName, categoryId) =>
    setConfirmState({ open: true, kind: "recipe", id: recipeId, name: recipeName, extraCategoryId: categoryId });
  const requestClearAll = () =>
    setConfirmState({ open: true, kind: "clearAll", id: null, name: "todo el catálogo de Costos y Recetas", extraCategoryId: null });

  const executeConfirmedDelete = () => {
    if (confirmState.kind === "clearAll") {
      setCategories([]);
      setPorcentajesRows([]);
      setRecipes({});
      setPreciosRows([]);
      setSalesByRow({});
      goHome();
      notify("Módulo limpiado. Ahora puedes armar tus categorías y platos desde cero.", "info");
    } else if (confirmState.kind === "category") {
      const targetCat = categories.find((c) => c.id === confirmState.id);
      const orphanIds = new Set(targetCat?.recipeIds || []);
      const keptByOtherCats = new Set(
        categories.filter((c) => c.id !== confirmState.id).flatMap((c) => c.recipeIds || []),
      );
      const toDeleteIds = [...orphanIds].filter((rid) => !keptByOtherCats.has(rid));
      const pctRowsToRemove = new Set(toDeleteIds.map((rid) => recipes[rid]?.porcentajesRow).filter(Boolean));
      const precioRowsToRemove = new Set(
        preciosRows.filter((r) => toDeleteIds.includes(r.recipeSheet)).map((r) => r.row),
      );
      setCategories((prev) => prev.filter((c) => c.id !== confirmState.id));
      if (toDeleteIds.length > 0) {
        setRecipes((prev) => {
          const next = { ...prev };
          for (const rid of toDeleteIds) delete next[rid];
          return next;
        });
        setPreciosRows((prev) => prev.filter((r) => !toDeleteIds.includes(r.recipeSheet)));
        if (pctRowsToRemove.size > 0) setPorcentajesRows((prev) => prev.filter((r) => !pctRowsToRemove.has(r.row)));
        if (precioRowsToRemove.size > 0) {
          setSalesByRow((prev) => {
            const next = { ...prev };
            for (const rNum of precioRowsToRemove) delete next[rNum];
            return next;
          });
        }
      }
      if (screen.categoryId === confirmState.id) goHome();
      notify(`Categoría «${confirmState.name}» eliminada.`, "info");
    } else if (confirmState.kind === "recipe") {
      const rid = confirmState.id;
      const pctRowNum = recipes[rid]?.porcentajesRow;
      const precioRowsToRemove = preciosRows.filter((r) => r.recipeSheet === rid).map((r) => r.row);
      setCategories((prev) => prev.map((c) => ({ ...c, recipeIds: (c.recipeIds || []).filter((id) => id !== rid) })));
      setRecipes((prev) => {
        const next = { ...prev };
        delete next[rid];
        return next;
      });
      setPreciosRows((prev) => prev.filter((r) => r.recipeSheet !== rid));
      if (pctRowNum) setPorcentajesRows((prev) => prev.filter((r) => r.row !== pctRowNum));
      if (precioRowsToRemove.length > 0) {
        setSalesByRow((prev) => {
          const next = { ...prev };
          for (const rNum of precioRowsToRemove) delete next[rNum];
          return next;
        });
      }
      if (screen.recipeId === rid) handleBackFromRecipe();
      notify(`Receta «${confirmState.name}» eliminada.`, "info");
    }
    setConfirmState({ open: false, kind: null, id: null, name: "", extraCategoryId: null });
  };

  const handleUpdateRecipe = (recipeId, changes) => {
    setRecipes((prev) => ({ ...prev, [recipeId]: { ...prev[recipeId], ...changes } }));
    if (typeof changes.displayName === "string") {
      const upperName = changes.displayName.trim().toUpperCase();
      if (upperName) {
        const linkedPctRow = recipes[recipeId]?.porcentajesRow;
        if (linkedPctRow) {
          setPorcentajesRows((prev) => prev.map((r) => (r.row === linkedPctRow ? { ...r, name: upperName } : r)));
        }
        setPreciosRows((prev) => prev.map((r) => (r.recipeSheet === recipeId ? { ...r, name: upperName } : r)));
      }
    }
  };

  const handleUpdatePorcentajesRow = (rowNumber, changes) =>
    setPorcentajesRows((prev) => prev.map((r) => (r.row === rowNumber ? { ...r, ...changes } : r)));

  const handleAddPorcentajesRow = () =>
    setPorcentajesRows((prev) => {
      const nextRow = prev.reduce((m, r) => Math.max(m, r.row), 0) + 1;
      return [...prev, { row: nextRow, top: nextRow, name: "", days15: 0, days30: 0, autoDouble: true }];
    });

  const handleUpdatePorcentajesDays30 = (rowNumber, days30) =>
    setPorcentajesRows((prev) =>
      prev.map((r) => (r.row === rowNumber ? { ...r, days30, days15: Math.round(days30 / 2) } : r)),
    );

  const handleSyncIndirectsToAll = (workers, monthlyExpenses) => {
    setRecipes((prev) => {
      const next = {};
      for (const [key, rec] of Object.entries(prev)) {
        next[key] = { ...rec, workers: workers.map((w) => ({ ...w })), monthlyExpenses: monthlyExpenses.map((e) => ({ ...e })) };
      }
      return next;
    });
    notify("Nómina y Gastos Mensuales sincronizados en todas las fichas de recetas.", "success");
  };

  const handleUpdateGainPercent = (rowNumber, gainPercent) =>
    setPreciosRows((prev) => prev.map((r) => (r.row === rowNumber ? { ...r, gainPercent } : r)));

  const handleApplyMarginToPrecios = (recipeId, marginPercent) => {
    const existing = preciosRows.find((r) => r.recipeSheet === recipeId);
    if (existing) {
      handleUpdateGainPercent(existing.row, marginPercent);
    } else {
      const rec = recipes[recipeId];
      if (!rec) return;
      setPreciosRows((prev) => [
        ...prev,
        {
          row: prev.reduce((m, r) => Math.max(m, r.row), 0) + 1,
          name: (rec.displayName || rec.sheetName).toUpperCase(),
          gainPercent: marginPercent,
          recipeSheet: recipeId,
          defaultCalculadoraSales: 0,
        },
      ]);
    }
    notify(`Margen de ${marginPercent}% fijado en la tabla de Precios Oficiales.`, "success");
  };

  const handleUpdateSalesQty = (rowNumber, qty) => setSalesByRow((prev) => ({ ...prev, [rowNumber]: qty }));

  const handleResetCalculadora = () => {
    setSalesByRow({});
    notify("Unidades vendidas limpiadas en la Calculadora.", "info");
  };

  const handleLoadMonthlyGoalsToCalculadora = () => {
    const nextSales = {};
    for (const pRow of preciosRows) {
      const rec = recipes[pRow.recipeSheet];
      if (rec) {
        const pctRow = rec.porcentajesRow ? porcentajesInfo.rowsByRowNumber[rec.porcentajesRow] : null;
        nextSales[pRow.row] = pctRow ? pctRow.days30 : rec.batchQty || 0;
      }
    }
    setSalesByRow(nextSales);
    notify("Metas mensuales (30 días) cargadas en la Calculadora.", "success");
  };

  const handleSaveManual = async () => {
    const payload = { categories, porcentajesRows, recipes, preciosRows, salesByRow };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota
    }
    await persistToBackend(payload, { showToast: true });
  };

  const handleResetToFactoryExcel = () => {
    setCategories(INITIAL_CATEGORIES);
    setPorcentajesRows(INITIAL_PORCENTAJES);
    setRecipes(INITIAL_RECIPES);
    setPreciosRows(INITIAL_PRECIOS);
    setSalesByRow({ 3: 900 });
    goHome();
    notify("Catálogo restaurado a los datos base de ejemplo.", "info");
  };

  const handleImportVentasReales = async () => {
    setImportingVentas(true);
    try {
      const res = await backofficeApi.getCostosVentasReales();
      const items = res?.items || [];
      if (items.length === 0) {
        notify("No se encontraron ventas registradas en los últimos 30 días en el POS.", "info");
        return;
      }
      let matchedCount = 0;
      const nextRows = porcentajesRows.map((row) => {
        if (!row.name || !row.name.trim()) return row;
        const rNorm = normalizeName(row.name);
        const found = items.find((it) => {
          const pNorm = normalizeName(it.nombre);
          return pNorm === rNorm || pNorm.includes(rNorm) || rNorm.includes(pNorm);
        });
        if (!found) return row;
        matchedCount += 1;
        return { ...row, days15: Number(found.ventas15Dias) || 0, days30: Number(found.ventas30Dias) || 0, autoDouble: false };
      });
      setPorcentajesRows(nextRows);
      notify(
        matchedCount > 0
          ? `Se importaron ventas reales del POS para ${matchedCount} producto(s).`
          : "Ningún nombre de fila coincidió con los productos vendidos del POS.",
        matchedCount > 0 ? "success" : "info",
      );
    } catch (e) {
      notify(e?.message || "No se pudieron consultar las ventas reales del POS.", "error");
    } finally {
      setImportingVentas(false);
    }
  };

  const handleLinkPosProduct = (rowNumber, productoPosId) =>
    setPreciosRows((prev) =>
      prev.map((r) => (r.row === rowNumber ? { ...r, productoPosId: productoPosId ? Number(productoPosId) : null } : r)),
    );

  const handleApplyPrecioPos = async (rowNumber, productoId, precioVenta, precioCompra) => {
    if (!productoId) {
      notify("Selecciona primero el producto del POS que deseas actualizar.", "info");
      return;
    }
    setApplyingPosId(rowNumber);
    try {
      const updated = await backofficeApi.aplicarCostosPrecioPos({
        productoId: Number(productoId),
        precioVenta: Math.round(Number(precioVenta) || 0),
        precioCompra: Number((Number(precioCompra) || 0).toFixed(2)),
      });
      setPosProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? { ...p, precio: updated.precio, precioCompra: updated.precioCompra } : p)),
      );
      notify(
        `Precio oficial C$ ${updated.precio} y costo C$ ${Number(updated.precioCompra).toFixed(2)} aplicados a «${updated.nombre}» en el POS.`,
        "success",
      );
    } catch (e) {
      notify(e?.message || "No se pudo actualizar el producto en el POS.", "error");
    } finally {
      setApplyingPosId(null);
    }
  };

  const activeCategoryObj = categories.find((c) => c.id === screen.categoryId);
  const fromCategoryObj = categories.find((c) => c.id === screen.fromCategoryId);
  const activeRecipeObj = screen.recipeId ? recipes[screen.recipeId] : null;
  const activeRecipeOfficialPriceRow = activeRecipeObj
    ? preciosRows.find((r) => r.recipeSheet === activeRecipeObj.id)
    : null;

  return {
    categories,
    recipes,
    porcentajesInfo,
    preciosInfo,
    calculadoraInfo,
    screen,
    confirmState,
    setConfirmState,
    syncStatus,
    posProducts,
    importingVentas,
    applyingPosId,
    activeCategoryObj,
    fromCategoryObj,
    activeRecipeObj,
    activeRecipeOfficialPriceRow,
    goHome,
    openCategory,
    openRecipe,
    openTool,
    handleBackFromRecipe,
    handleCreateCategory,
    handleUpdateCategory,
    handleCreateRecipe,
    requestDeleteCategory,
    requestDeleteRecipe,
    requestClearAll,
    executeConfirmedDelete,
    handleUpdateRecipe,
    handleUpdatePorcentajesRow,
    handleAddPorcentajesRow,
    handleUpdatePorcentajesDays30,
    handleSyncIndirectsToAll,
    handleUpdateGainPercent,
    handleApplyMarginToPrecios,
    handleUpdateSalesQty,
    handleResetCalculadora,
    handleLoadMonthlyGoalsToCalculadora,
    handleSaveManual,
    handleResetToFactoryExcel,
    handleImportVentasReales,
    handleLinkPosProduct,
    handleApplyPrecioPos,
  };
}
