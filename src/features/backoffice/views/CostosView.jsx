import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  Calculator,
  RotateCcw,
  Save,
  ChevronRight,
  Percent,
  TrendingUp,
  Layers,
  Eraser,
  Cloud,
  Loader2,
  Lock,
  KeyRound,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BackofficePageShell } from '../components/Skeletons.jsx';
import { ConfirmModal } from '../../../components/ui/ConfirmModal.jsx';
import { useSnackbar } from '../../../contexts/SnackbarContext.jsx';
import { backofficeApi } from '../services/backofficeApi.js';
import {
  INITIAL_CATEGORIES,
  INITIAL_PORCENTAJES,
  INITIAL_RECIPES,
  INITIAL_PRECIOS,
  calculatePorcentajesTable,
  calculatePreciosTable,
  calculateCalculadoraTable,
} from '../utils/costosData';
import CostosHomeMenu from '../costs/CostosHomeMenu';
import CostosSubMenu from '../costs/CostosSubMenu';
import CostosRecipeSheet from '../costs/CostosRecipeSheet';
import CostosPorcentajesSheet from '../costs/CostosPorcentajesSheet';
import CostosPreciosSheet from '../costs/CostosPreciosSheet';
import CostosCalculadoraSheet from '../costs/CostosCalculadoraSheet';

const STORAGE_KEY = 'nando_costos_saas_v4';
const PIN_COSTOS_KEY = 'PinModuloCostos';
const PIN_GLOBAL_KEY = 'PinCancelacionPedidos';

export function CostosView({ showMessage }) {
  const snackbar = useSnackbar();
  const notify = useCallback((msg, variant = 'info') => {
    if (showMessage) {
      showMessage(msg, variant);
      return;
    }
    if (variant === 'success') snackbar.success(msg);
    else if (variant === 'error') snackbar.error(msg);
    else snackbar.info(msg);
  }, [showMessage, snackbar]);

  // 1. Estado de Categorías Dinámicas
  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categories)) {
          return parsed.categories;
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_CATEGORIES;
  });

  // 2. Estado de Porcentajes
  const [porcentajesRows, setPorcentajesRows] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.porcentajesRows)) {
          return parsed.porcentajesRows;
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_PORCENTAJES;
  });

  // 3. Estado de Recetas / Fichas Técnicas
  const [recipes, setRecipes] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.recipes && typeof parsed.recipes === 'object') {
          return parsed.recipes;
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_RECIPES;
  });

  // 4. Estado de Precios Oficiales
  const [preciosRows, setPreciosRows] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.preciosRows)) {
          return parsed.preciosRows;
        }
      }
    } catch {
      // Fallback
    }
    return INITIAL_PRECIOS;
  });

  // 5. Estado de Simulación de Ventas en Calculadora
  const [salesByRow, setSalesByRow] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.salesByRow) return parsed.salesByRow;
      }
    } catch {
      // Fallback
    }
    return { 3: 900 };
  });

  // Navegación limpia entre pantallas
  const [screen, setScreen] = useState({
    type: 'home', // 'home' | 'submenu' | 'recipe' | 'porcentajes' | 'precios' | 'calculadora'
    categoryId: null,
    recipeId: null,
    fromCategoryId: null,
  });

  // Confirmación de eliminación o limpieza
  const [confirmState, setConfirmState] = useState({
    open: false,
    kind: null, // 'category' | 'recipe' | 'clearAll'
    id: null,
    name: '',
    extraCategoryId: null,
  });

  // Estado de sincronización con Backend SQLite y catálogo POS
  const [syncStatus, setSyncStatus] = useState('loading'); // 'loading' | 'saving' | 'saved' | 'error'
  const [posProducts, setPosProducts] = useState([]);
  const [importingVentas, setImportingVentas] = useState(false);
  const [applyingPosId, setApplyingPosId] = useState(null);
  const hydratedFromBackendRef = useRef(false);
  const skipNextAutoSaveRef = useRef(true);

  const persistToBackend = useCallback(async (payloadObj, { showToast = false } = {}) => {
    setSyncStatus('saving');
    try {
      const jsonStr = JSON.stringify(payloadObj);
      await backofficeApi.saveCostosEstado(jsonStr);
      setSyncStatus('saved');
      if (showToast) {
        notify('Cambios guardados en la base de datos del servidor.', 'success');
      }
    } catch (err) {
      console.error('Error guardando costos en backend:', err);
      setSyncStatus('error');
      if (showToast) {
        notify('Guardado localmente (servidor no disponible).', 'info');
      }
    }
  }, [notify]);

  // Seguridad con PIN para proteger sueldos, costos y utilidades
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [configuredPin, setConfiguredPin] = useState(null);
  const [hasCustomCostosPin, setHasCustomCostosPin] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  // Carga inicial desde Backend SQLite + Productos reales del POS + PIN de seguridad
  useEffect(() => {
    let mounted = true;
    Promise.all([
      backofficeApi.getCostosEstado().catch(() => null),
      backofficeApi.listProductos({ page: 1, pageSize: 200 }).catch(() => null),
      backofficeApi.configuraciones().catch(() => []),
    ]).then(([estadoRes, prodRes, cfgRes]) => {
      if (!mounted) return;
      if (estadoRes?.inicializado && estadoRes?.datosJson) {
        try {
          const parsed = JSON.parse(estadoRes.datosJson);
          skipNextAutoSaveRef.current = true;
          if (Array.isArray(parsed.categories)) setCategories(parsed.categories);
          if (Array.isArray(parsed.porcentajesRows)) setPorcentajesRows(parsed.porcentajesRows);
          if (parsed.recipes && typeof parsed.recipes === 'object') setRecipes(parsed.recipes);
          if (Array.isArray(parsed.preciosRows)) setPreciosRows(parsed.preciosRows);
          if (parsed.salesByRow && typeof parsed.salesByRow === 'object') setSalesByRow(parsed.salesByRow);
        } catch (e) {
          console.error('Error parseando CostosEstados desde SQLite:', e);
        }
      }
      hydratedFromBackendRef.current = true;
      setSyncStatus('saved');

      const prodItems = Array.isArray(prodRes?.items) ? prodRes.items : Array.isArray(prodRes) ? prodRes : [];
      setPosProducts(prodItems.filter((p) => p && p.activo !== false));

      const cfgList = Array.isArray(cfgRes) ? cfgRes : cfgRes?.items || [];
      const customPinRow = cfgList.find((c) => String(c?.clave ?? c?.Clave ?? '') === PIN_COSTOS_KEY);
      const globalPinRow = cfgList.find((c) => String(c?.clave ?? c?.Clave ?? '') === PIN_GLOBAL_KEY);
      const customVal = String(customPinRow?.valor ?? customPinRow?.Valor ?? '').trim();
      const globalVal = String(globalPinRow?.valor ?? globalPinRow?.Valor ?? '').trim();
      if (customVal) {
        setConfiguredPin(customVal);
        setHasCustomCostosPin(true);
      } else {
        setConfiguredPin(globalVal || '0000');
        setHasCustomCostosPin(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleUnlockSubmit = (e) => {
    e.preventDefault();
    const entered = pinInput.trim();
    if (!entered) {
      setPinError('Ingresa el PIN de seguridad.');
      return;
    }
    if (configuredPin === null) {
      setPinError('Cargando configuración de seguridad, intenta de nuevo.');
      return;
    }
    if (entered !== configuredPin) {
      setPinError('PIN incorrecto. Verifica e intenta nuevamente.');
      setPinInput('');
      return;
    }
    setPinError('');
    setPinInput('');
    setPinUnlocked(true);
  };

  const handleSaveCustomPin = async (e) => {
    e.preventDefault();
    const p1 = newPinInput.trim();
    const p2 = confirmPinInput.trim();
    if (p1.length < 4) {
      notify('El PIN debe tener al menos 4 dígitos o caracteres.', 'error');
      return;
    }
    if (p1 !== p2) {
      notify('Los dos PIN ingresados no coinciden.', 'error');
      return;
    }
    setSavingPin(true);
    try {
      await backofficeApi.upsertConfiguracion(
        PIN_COSTOS_KEY,
        p1,
        'PIN exclusivo de acceso al módulo de Costos, Escandallos y Recetas'
      );
      setConfiguredPin(p1);
      setHasCustomCostosPin(true);
      setPinModalOpen(false);
      setNewPinInput('');
      setConfirmPinInput('');
      notify('PIN exclusivo de Costos guardado en SQLite.', 'success');
    } catch (err) {
      notify(err?.message || 'No se pudo guardar el PIN en el servidor.', 'error');
    } finally {
      setSavingPin(false);
    }
  };

  // Guardado automático en localStorage y sincronización con Backend SQLite (debounce 800ms)
  useEffect(() => {
    const payload = {
      categories,
      porcentajesRows,
      recipes,
      preciosRows,
      salesByRow,
    };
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

  // Cálculos matemáticos en tiempo real
  const porcentajesInfo = useMemo(
    () => calculatePorcentajesTable(porcentajesRows),
    [porcentajesRows]
  );

  const preciosInfo = useMemo(
    () => calculatePreciosTable(preciosRows, recipes, porcentajesInfo),
    [preciosRows, recipes, porcentajesInfo]
  );

  const calculadoraInfo = useMemo(
    () => calculateCalculadoraTable(preciosInfo, salesByRow),
    [preciosInfo, salesByRow]
  );

  // Navegación
  const goHome = () =>
    setScreen({ type: 'home', categoryId: null, recipeId: null, fromCategoryId: null });

  const openCategory = (categoryId) =>
    setScreen({
      type: 'submenu',
      categoryId,
      recipeId: null,
      fromCategoryId: categoryId,
    });

  const openRecipe = (recipeId, fromCategoryId = null) =>
    setScreen({
      type: 'recipe',
      categoryId: null,
      recipeId,
      fromCategoryId,
    });

  const openTool = (toolId) =>
    setScreen({
      type: toolId,
      categoryId: null,
      recipeId: null,
      fromCategoryId: null,
    });

  const handleBackFromRecipe = () => {
    if (screen.fromCategoryId && categories.some((c) => c.id === screen.fromCategoryId)) {
      openCategory(screen.fromCategoryId);
    } else {
      goHome();
    }
  };

  // ========================================================================
  // CRUD DE CATEGORÍAS Y RECETAS (Crear desde cero, Editar, Eliminar)
  // ========================================================================

  const createNewRecipeInternal = ({ categoryId, name, batchQty = 60, gainPercent = 30 }) => {
    const cleanName = name.trim();
    const sheetCode = cleanName.toUpperCase().slice(0, 18);
    const uniqueId = recipes[sheetCode] ? `${sheetCode}-${Date.now().toString().slice(-3)}` : sheetCode;

    // Tomar como base los costos indirectos y gastos mensuales de una receta existente, o plantilla limpia en C$ 0
    const refRecipe = recipes['H. RES'] || Object.values(recipes)[0];
    const baseWorkers = refRecipe?.workers
      ? refRecipe.workers.map((w) => ({ ...w }))
      : [
          { id: 'w-1', name: 'Personal / Nómina 1', amount: 0 },
          { id: 'w-2', name: 'Personal / Nómina 2', amount: 0 },
        ];
    const baseExpenses = refRecipe?.monthlyExpenses
      ? refRecipe.monthlyExpenses.map((e) => ({ ...e }))
      : [
          { id: 'exp-1', name: 'Gas', amount: 0 },
          { id: 'exp-2', name: 'Luz / Energía', amount: 0 },
          { id: 'exp-3', name: 'Agua', amount: 0 },
          { id: 'exp-4', name: 'Alquiler / Otros', amount: 0 },
        ];

    // Buscar una fila vacía en PORCENTAJES o crear una nueva al final (empezando en #1 si está vacío)
    let targetPctRow = null;
    const emptyPct = porcentajesRows.find((r) => !r.name || r.name.trim() === '');
    if (emptyPct) {
      targetPctRow = emptyPct.row;
      setPorcentajesRows((prev) =>
        prev.map((r) =>
          r.row === targetPctRow
            ? {
                ...r,
                name: cleanName.toUpperCase(),
                days15: Math.round(batchQty / 2),
                days30: batchQty,
                autoDouble: true,
              }
            : r
        )
      );
    } else {
      const maxRow = porcentajesRows.reduce((m, r) => Math.max(m, r.row), 0);
      targetPctRow = maxRow + 1;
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

    // Crear la ficha de la receta con 8 filas iniciales listas para llenar
    const newRecipeObj = {
      id: uniqueId,
      sheetName: uniqueId,
      displayName: cleanName,
      title: `COSTOS Y PRECIO DE VENTA ${cleanName.toUpperCase()}`,
      batchQty,
      batchLinkedToPorcentajes: true,
      porcentajesRow: targetPctRow,
      customMarginPercent: [20, 25, 30].includes(Number(gainPercent)) ? 35 : gainPercent,
      ingredients: Array.from({ length: 8 }, (_, idx) => ({
        id: `ing-${idx + 1}`,
        name: '',
        unitCost: 0,
      })),
      workers: baseWorkers,
      monthlyExpenses: baseExpenses,
    };

    setRecipes((prev) => ({
      ...prev,
      [uniqueId]: newRecipeObj,
    }));

    // Vincular a la categoría seleccionada
    if (categoryId) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === categoryId
            ? { ...c, recipeIds: [...(c.recipeIds || []), uniqueId] }
            : c
        )
      );
    }

    // Agregar también a la tabla PRECIOS
    setPreciosRows((prev) => {
      const maxRow = prev.reduce((m, r) => Math.max(m, r.row), 0);
      return [
        ...prev,
        {
          row: maxRow + 1,
          name: cleanName.toUpperCase(),
          gainPercent,
          recipeSheet: uniqueId,
          defaultCalculadoraSales: 0,
        },
      ];
    });

    return uniqueId;
  };

  const handleCreateCategory = ({ name, description, type, initialRecipeName }) => {
    const newCatId = `cat-${Date.now()}`;
    const newCategory = {
      id: newCatId,
      name,
      description,
      type: type || 'food',
      recipeIds: [],
    };

    setCategories((prev) => [newCategory, ...prev]);

    if (initialRecipeName) {
      const createdRecipeId = createNewRecipeInternal({
        categoryId: newCatId,
        name: initialRecipeName,
        batchQty: 60,
        gainPercent: 30,
      });
      openRecipe(createdRecipeId, newCatId);
      notify(
          `Categoría «${name}» y plato «${initialRecipeName}» creados.`,
          'success'
        );
    } else {
      notify(`Categoría «${name}» creada correctamente.`, 'success');
    }
  };

  const handleUpdateCategory = (catId, changes) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, ...changes } : c))
    );
    notify('Categoría actualizada.', 'success');
  };

  const requestDeleteCategory = (catId, catName) => {
    setConfirmState({
      open: true,
      kind: 'category',
      id: catId,
      name: catName,
      extraCategoryId: null,
    });
  };

  const handleCreateRecipe = ({ categoryId, name, batchQty, gainPercent }) => {
    const newId = createNewRecipeInternal({ categoryId, name, batchQty, gainPercent });
    openRecipe(newId, categoryId);
    notify(`Ficha de costos para «${name}» creada.`, 'success');
  };

  const requestDeleteRecipe = (recipeId, recipeName, categoryId) => {
    setConfirmState({
      open: true,
      kind: 'recipe',
      id: recipeId,
      name: recipeName,
      extraCategoryId: categoryId,
    });
  };

  const requestClearAll = () => {
    setConfirmState({
      open: true,
      kind: 'clearAll',
      id: null,
      name: 'todo el catálogo de Costos y Recetas',
      extraCategoryId: null,
    });
  };

  const executeConfirmedDelete = () => {
    if (confirmState.kind === 'clearAll') {
      setCategories([]);
      setPorcentajesRows([]);
      setRecipes({});
      setPreciosRows([]);
      setSalesByRow({});
      goHome();
      notify('Módulo limpiado. Ahora puedes armar tus categorías y platos desde cero.', 'info');
    } else if (confirmState.kind === 'category') {
      const targetCat = categories.find((c) => c.id === confirmState.id);
      const orphanIds = new Set(targetCat?.recipeIds || []);
      // Verificar si alguna receta pertenece también a otra categoría
      const keptByOtherCats = new Set(
        categories
          .filter((c) => c.id !== confirmState.id)
          .flatMap((c) => c.recipeIds || [])
      );
      const toDeleteIds = [...orphanIds].filter((rid) => !keptByOtherCats.has(rid));
      const pctRowsToRemove = new Set(
        toDeleteIds.map((rid) => recipes[rid]?.porcentajesRow).filter(Boolean)
      );
      const precioRowsToRemove = new Set(
        preciosRows.filter((r) => toDeleteIds.includes(r.recipeSheet)).map((r) => r.row)
      );

      setCategories((prev) => prev.filter((c) => c.id !== confirmState.id));
      if (toDeleteIds.length > 0) {
        setRecipes((prev) => {
          const next = { ...prev };
          for (const rid of toDeleteIds) delete next[rid];
          return next;
        });
        setPreciosRows((prev) => prev.filter((r) => !toDeleteIds.includes(r.recipeSheet)));
        if (pctRowsToRemove.size > 0) {
          setPorcentajesRows((prev) => prev.filter((r) => !pctRowsToRemove.has(r.row)));
        }
        if (precioRowsToRemove.size > 0) {
          setSalesByRow((prev) => {
            const next = { ...prev };
            for (const rNum of precioRowsToRemove) delete next[rNum];
            return next;
          });
        }
      }
      if (screen.categoryId === confirmState.id) {
        goHome();
      }
      notify(`Categoría «${confirmState.name}» eliminada.`, 'info');
    } else if (confirmState.kind === 'recipe') {
      const rid = confirmState.id;
      const pctRowNum = recipes[rid]?.porcentajesRow;
      const precioRowsToRemove = preciosRows.filter((r) => r.recipeSheet === rid).map((r) => r.row);

      setCategories((prev) =>
        prev.map((c) => ({
          ...c,
          recipeIds: (c.recipeIds || []).filter((id) => id !== rid),
        }))
      );
      setRecipes((prev) => {
        const next = { ...prev };
        delete next[rid];
        return next;
      });
      setPreciosRows((prev) => prev.filter((r) => r.recipeSheet !== rid));
      if (pctRowNum) {
        setPorcentajesRows((prev) => prev.filter((r) => r.row !== pctRowNum));
      }
      if (precioRowsToRemove.length > 0) {
        setSalesByRow((prev) => {
          const next = { ...prev };
          for (const rNum of precioRowsToRemove) delete next[rNum];
          return next;
        });
      }
      if (screen.recipeId === rid) {
        handleBackFromRecipe();
      }
      notify(`Receta «${confirmState.name}» eliminada.`, 'info');
    }
    setConfirmState({ open: false, kind: null, id: null, name: '', extraCategoryId: null });
  };

  // ========================================================================
  // HANDLERS DE EDICIÓN DE RECETAS, PORCENTAJES, PRECIOS Y CALCULADORA
  // ========================================================================

  const handleUpdateRecipe = (recipeId, changes) => {
    setRecipes((prev) => ({
      ...prev,
      [recipeId]: {
        ...prev[recipeId],
        ...changes,
      },
    }));
    if (typeof changes.displayName === 'string') {
      const upperName = changes.displayName.trim().toUpperCase();
      if (upperName) {
        const linkedPctRow = recipes[recipeId]?.porcentajesRow;
        if (linkedPctRow) {
          setPorcentajesRows((prev) =>
            prev.map((r) => (r.row === linkedPctRow ? { ...r, name: upperName } : r))
          );
        }
        setPreciosRows((prev) =>
          prev.map((r) => (r.recipeSheet === recipeId ? { ...r, name: upperName } : r))
        );
      }
    }
  };

  const handleUpdatePorcentajesRow = (rowNumber, changes) => {
    setPorcentajesRows((prev) =>
      prev.map((r) => (r.row === rowNumber ? { ...r, ...changes } : r))
    );
  };

  const handleAddPorcentajesRow = () => {
    setPorcentajesRows((prev) => {
      const maxRow = prev.reduce((m, r) => Math.max(m, r.row), 0);
      const nextRow = maxRow + 1;
      return [
        ...prev,
        {
          row: nextRow,
          top: nextRow,
          name: '',
          days15: 0,
          days30: 0,
          autoDouble: true,
        },
      ];
    });
  };

  const handleUpdatePorcentajesDays30 = (rowNumber, days30) => {
    setPorcentajesRows((prev) =>
      prev.map((r) =>
        r.row === rowNumber ? { ...r, days30, days15: Math.round(days30 / 2) } : r
      )
    );
  };

  const handleSyncIndirectsToAll = (workers, monthlyExpenses) => {
    setRecipes((prev) => {
      const next = {};
      for (const [key, rec] of Object.entries(prev)) {
        next[key] = {
          ...rec,
          workers: workers.map((w) => ({ ...w })),
          monthlyExpenses: monthlyExpenses.map((e) => ({ ...e })),
        };
      }
      return next;
    });
    notify(
        'Nómina y Gastos Mensuales sincronizados en todas las fichas de recetas.',
        'success'
      );
  };

  const handleUpdateGainPercent = (rowNumber, gainPercent) => {
    setPreciosRows((prev) =>
      prev.map((r) => (r.row === rowNumber ? { ...r, gainPercent } : r))
    );
  };

  const handleApplyMarginToPrecios = (recipeId, marginPercent) => {
    const existing = preciosRows.find((r) => r.recipeSheet === recipeId);
    if (existing) {
      handleUpdateGainPercent(existing.row, marginPercent);
    } else {
      const rec = recipes[recipeId];
      if (!rec) return;
      const maxRow = preciosRows.reduce((m, r) => Math.max(m, r.row), 0);
      setPreciosRows((prev) => [
        ...prev,
        {
          row: maxRow + 1,
          name: (rec.displayName || rec.sheetName).toUpperCase(),
          gainPercent: marginPercent,
          recipeSheet: recipeId,
          defaultCalculadoraSales: 0,
        },
      ]);
    }
    notify(`Margen de ${marginPercent}% fijado en la tabla de Precios Oficiales.`, 'success');
  };

  const handleUpdateSalesQty = (rowNumber, qty) => {
    setSalesByRow((prev) => ({
      ...prev,
      [rowNumber]: qty,
    }));
  };

  const handleResetCalculadora = () => {
    setSalesByRow({});
    notify('Unidades vendidas limpiadas en la Calculadora.', 'info');
  };

  const handleLoadMonthlyGoalsToCalculadora = () => {
    const nextSales = {};
    for (const pRow of preciosRows) {
      const rec = recipes[pRow.recipeSheet];
      if (rec) {
        const pctRow = rec.porcentajesRow
          ? porcentajesInfo.rowsByRowNumber[rec.porcentajesRow]
          : null;
        nextSales[pRow.row] = pctRow ? pctRow.days30 : rec.batchQty || 0;
      }
    }
    setSalesByRow(nextSales);
    notify('Metas mensuales (30 días) cargadas en la Calculadora.', 'success');
  };

  const handleSaveManual = async () => {
    const payload = {
      categories,
      porcentajesRows,
      recipes,
      preciosRows,
      salesByRow,
    };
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
    notify('Catálogo restaurado a los datos base de ejemplo.', 'info');
  };

  const handleImportVentasReales = async () => {
    setImportingVentas(true);
    try {
      const res = await backofficeApi.getCostosVentasReales();
      const items = res?.items || [];
      if (items.length === 0) {
        notify('No se encontraron ventas registradas en los últimos 30 días en el POS.', 'info');
        return;
      }

      const normalize = (s) =>
        String(s || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim();

      let matchedCount = 0;
      setPorcentajesRows((prev) =>
        prev.map((row) => {
          if (!row.name || !row.name.trim()) return row;
          const rNorm = normalize(row.name);
          const found = items.find((it) => {
            const pNorm = normalize(it.nombre);
            return pNorm === rNorm || pNorm.includes(rNorm) || rNorm.includes(pNorm);
          });
          if (!found) return row;
          matchedCount += 1;
          return {
            ...row,
            days15: Number(found.ventas15Dias) || 0,
            days30: Number(found.ventas30Dias) || 0,
            autoDouble: false,
          };
        })
      );

      notify(
          matchedCount > 0
            ? `Se importaron ventas reales del POS para ${matchedCount} producto(s).`
            : 'Ningún nombre de fila coincidió con los productos vendidos del POS.',
          matchedCount > 0 ? 'success' : 'info'
        );
    } catch (e) {
      notify(e?.message || 'No se pudieron consultar las ventas reales del POS.', 'error');
    } finally {
      setImportingVentas(false);
    }
  };

  const handleLinkPosProduct = (rowNumber, productoPosId) => {
    setPreciosRows((prev) =>
      prev.map((r) =>
        r.row === rowNumber ? { ...r, productoPosId: productoPosId ? Number(productoPosId) : null } : r
      )
    );
  };

  const handleApplyPrecioPos = async (rowNumber, productoId, precioVenta, precioCompra) => {
    if (!productoId) {
      notify('Selecciona primero el producto del POS que deseas actualizar.', 'info');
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
        prev.map((p) =>
          p.id === updated.id
            ? { ...p, precio: updated.precio, precioCompra: updated.precioCompra }
            : p
        )
      );
      notify(
          `Precio oficial C$ ${updated.precio} y costo C$ ${Number(updated.precioCompra).toFixed(2)} aplicados a «${updated.nombre}» en el POS.`,
          'success'
        );
    } catch (e) {
      notify(e?.message || 'No se pudo actualizar el producto en el POS.', 'error');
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

  if (!pinUnlocked) {
    return (
      <BackofficePageShell maxWidth="full" className="min-w-0 py-10">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-lg text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <Lock size={26} />
          </div>
          <h2 className="text-lg font-extrabold text-slate-800">
            Acceso Protegido — Costos y Recetas
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">
            Este módulo contiene nómina, gastos del local y utilidades netas. Ingresa tu PIN de seguridad para continuar.
          </p>

          <form onSubmit={handleUnlockSubmit} className="mt-5 space-y-3 text-left">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {hasCustomCostosPin ? 'PIN exclusivo de Costos' : 'PIN de seguridad del Administrador'}
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError('');
                }}
                placeholder="••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white px-4 py-2.5 text-center text-lg font-black tracking-[0.35em] text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
              />
            </div>

            {pinError && (
              <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 text-center">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              disabled={configuredPin === null}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 py-2.5 px-4 text-xs font-bold text-white shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <ShieldCheck size={16} />
              {configuredPin === null ? 'Cargando seguridad…' : 'Desbloquear Módulo'}
            </button>
          </form>
        </div>
      </BackofficePageShell>
    );
  }

  return (
    <BackofficePageShell maxWidth="full" className="min-w-0 space-y-4 pb-10">
      {/* BARRA SUPERIOR UNIFICADA (Estilo Nando POS) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Ruta de Navegación Interactiva */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={goHome}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              screen.type === 'home'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Layers size={14} />
            Categorías y Recetas
          </button>

          {screen.type === 'submenu' && activeCategoryObj && (
            <>
              <ChevronRight size={14} className="text-slate-400" />
              <span className="rounded-xl bg-indigo-50 border border-indigo-200/80 px-3 py-1.5 text-xs font-extrabold text-indigo-800">
                {activeCategoryObj.name}
              </span>
            </>
          )}

          {screen.type === 'recipe' && activeRecipeObj && (
            <>
              {fromCategoryObj && (
                <>
                  <ChevronRight size={14} className="text-slate-400" />
                  <button
                    type="button"
                    onClick={() => openCategory(fromCategoryObj.id)}
                    className="rounded-xl bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    {fromCategoryObj.name}
                  </button>
                </>
              )}
              <ChevronRight size={14} className="text-slate-400" />
              <span className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                {activeRecipeObj.displayName || activeRecipeObj.sheetName}
              </span>
            </>
          )}

          {screen.type === 'porcentajes' && (
            <>
              <ChevronRight size={14} className="text-slate-400" />
              <span className="rounded-xl bg-indigo-50 border border-indigo-200/80 px-3 py-1.5 text-xs font-extrabold text-indigo-800">
                Porcentajes (G/V)
              </span>
            </>
          )}

          {screen.type === 'precios' && (
            <>
              <ChevronRight size={14} className="text-slate-400" />
              <span className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                Precios Oficiales
              </span>
            </>
          )}

          {screen.type === 'calculadora' && (
            <>
              <ChevronRight size={14} className="text-slate-400" />
              <span className="rounded-xl bg-blue-50 border border-blue-200/80 px-3 py-1.5 text-xs font-extrabold text-blue-800">
                Calculadora
              </span>
            </>
          )}
        </div>

        {/* Pestañas de Herramientas Globales + Acciones */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => openTool('porcentajes')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              screen.type === 'porcentajes'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Percent size={13} />
            Porcentajes
          </button>

          <button
            type="button"
            onClick={() => openTool('precios')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              screen.type === 'precios'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <TrendingUp size={13} />
            Precios
          </button>

          <button
            type="button"
            onClick={() => openTool('calculadora')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              screen.type === 'calculadora'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Calculator size={13} />
            Calculadora
          </button>

          <div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block" />

          <button
            type="button"
            onClick={requestClearAll}
            title="Vaciar todo para empezar desde cero"
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors cursor-pointer"
          >
            <Eraser size={13} />
            Limpiar todo
          </button>

          <button
            type="button"
            onClick={handleResetToFactoryExcel}
            title="Restaurar catálogo de ejemplo"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            Restaurar
          </button>

          <button
            type="button"
            onClick={() => {
              setNewPinInput('');
              setConfirmPinInput('');
              setPinModalOpen(true);
            }}
            title={hasCustomCostosPin ? 'Cambiar PIN exclusivo de Costos' : 'Configurar PIN exclusivo para Costos'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
          >
            <KeyRound size={13} />
            PIN
          </button>

          <button
            type="button"
            onClick={() => setPinUnlocked(false)}
            title="Bloquear módulo de Costos"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-100 p-1.5 text-slate-600 transition-colors cursor-pointer"
          >
            <Lock size={14} />
          </button>

          <button
            type="button"
            onClick={() => void handleSaveManual()}
            title="Clic para guardar manualmente en SQLite (también autoguarda en cada cambio)"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-xs transition-colors cursor-pointer border ${
              syncStatus === 'saving' || syncStatus === 'loading'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : syncStatus === 'error'
                  ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500'
                  : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
            }`}
          >
            {syncStatus === 'saving' || syncStatus === 'loading' ? (
              <Loader2 size={13} className="animate-spin" />
            ) : syncStatus === 'saved' ? (
              <Cloud size={13} className="text-emerald-400" />
            ) : (
              <Save size={13} />
            )}
            {syncStatus === 'loading'
              ? 'Cargando…'
              : syncStatus === 'saving'
                ? 'Guardando…'
                : syncStatus === 'error'
                  ? 'Reintentar guardar'
                  : 'Guardado (SQLite)'}
          </button>
        </div>
      </div>

      {/* CONTENIDO DE LA PANTALLA ACTIVA */}
      {screen.type === 'home' && (
        <CostosHomeMenu
          categories={categories}
          recipes={recipes}
          porcentajesInfo={porcentajesInfo}
          preciosInfo={preciosInfo}
          calculadoraInfo={calculadoraInfo}
          onOpenSubmenu={openCategory}
          onOpenRecipe={openRecipe}
          onOpenTool={openTool}
          onCreateCategory={handleCreateCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={requestDeleteCategory}
          onCreateRecipe={handleCreateRecipe}
        />
      )}

      {screen.type === 'submenu' && (
        <CostosSubMenu
          category={activeCategoryObj}
          recipes={recipes}
          porcentajesInfo={porcentajesInfo}
          onBackHome={goHome}
          onSelectRecipe={openRecipe}
          onCreateRecipe={handleCreateRecipe}
          onDeleteRecipe={requestDeleteRecipe}
        />
      )}

      {screen.type === 'recipe' && (
        <CostosRecipeSheet
          recipe={activeRecipeObj}
          porcentajesInfo={porcentajesInfo}
          officialGainPercent={activeRecipeOfficialPriceRow?.gainPercent ?? null}
          onBack={handleBackFromRecipe}
          onUpdateRecipe={handleUpdateRecipe}
          onUpdatePorcentajesDays30={handleUpdatePorcentajesDays30}
          onSyncIndirectsToAll={handleSyncIndirectsToAll}
          onApplyMarginToPrecios={handleApplyMarginToPrecios}
        />
      )}

      {screen.type === 'porcentajes' && (
        <CostosPorcentajesSheet
          porcentajesInfo={porcentajesInfo}
          onBackHome={goHome}
          onUpdateRow={handleUpdatePorcentajesRow}
          onAddRow={handleAddPorcentajesRow}
          onImportVentasReales={handleImportVentasReales}
          importingVentas={importingVentas}
        />
      )}

      {screen.type === 'precios' && (
        <CostosPreciosSheet
          preciosInfo={preciosInfo}
          onBackHome={goHome}
          onUpdateGainPercent={handleUpdateGainPercent}
          onOpenRecipe={openRecipe}
          posProducts={posProducts}
          onLinkPosProduct={handleLinkPosProduct}
          onApplyPrecioPos={handleApplyPrecioPos}
          applyingPosId={applyingPosId}
        />
      )}

      {screen.type === 'calculadora' && (
        <CostosCalculadoraSheet
          calculadoraInfo={calculadoraInfo}
          onBackHome={goHome}
          onUpdateSalesQty={handleUpdateSalesQty}
          onResetSales={handleResetCalculadora}
          onLoadMonthlyGoals={handleLoadMonthlyGoalsToCalculadora}
        />
      )}

      {/* Modal de Confirmación para Eliminar o Limpiar Todo */}
      <ConfirmModal
        open={confirmState.open}
        title={
          confirmState.kind === 'clearAll'
            ? 'Limpiar todo el módulo de Costos'
            : confirmState.kind === 'category'
              ? 'Eliminar categoría de costos'
              : 'Eliminar ficha de receta'
        }
        message={
          confirmState.kind === 'clearAll'
            ? 'Se vaciarán todas las categorías, platos, porcentajes y precios para empezar desde cero. ¿Deseas continuar?'
            : confirmState.kind === 'category'
              ? `¿Seguro que deseas eliminar la categoría «${confirmState.name}» y sus recetas asociadas?`
              : `¿Seguro que deseas eliminar la ficha de costos «${confirmState.name}»?`
        }
        confirmLabel={confirmState.kind === 'clearAll' ? 'Sí, limpiar todo' : 'Sí, eliminar'}
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={executeConfirmedDelete}
        onClose={() =>
          setConfirmState({
            open: false,
            kind: null,
            id: null,
            name: '',
            extraCategoryId: null,
          })
        }
      />

      {/* Modal para Configurar / Cambiar PIN Exclusivo de Costos */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-800">
                  PIN Exclusivo de Costos
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {hasCustomCostosPin
                    ? 'Actualmente tienes un PIN exclusivo configurado.'
                    : 'Actualmente usa el PIN global de pedidos. Define uno propio si deseas mayor privacidad.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveCustomPin} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nuevo PIN (mín. 4 dígitos)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  autoFocus
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="Ej. 2580"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold tracking-widest text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirmar Nuevo PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  placeholder="Repite el PIN"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold tracking-widest text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPin}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
                >
                  {savingPin ? 'Guardando…' : 'Guardar PIN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </BackofficePageShell>
  );
}

export default CostosView;
