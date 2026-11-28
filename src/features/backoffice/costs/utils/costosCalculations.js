/**
 * Funciones puras de cálculo de costos, recetas, precios y calculadora.
 * Extraídas de `costosData.js` para mantener lógica separada de los datos iniciales.
 */

/**
 * Calcula la hoja PORCENTAJES (sheet1):
 * Suma E2:E45 (30 DIAS) y para cada fila calcula:
 *   porcentajeDecimal = days30 / totalDays30
 */
export function calculatePorcentajesTable(porcentajesRows) {
  const totalDays15 = porcentajesRows.reduce((acc, r) => acc + (Number(r.days15) || 0), 0);
  const totalDays30 = porcentajesRows.reduce((acc, r) => acc + (Number(r.days30) || 0), 0);

  const rowsByRowNumber = {};
  const computedRows = porcentajesRows.map((row) => {
    const days30 = Number(row.days30) || 0;
    const pctDecimal = totalDays30 > 0 ? days30 / totalDays30 : 0;
    const item = {
      ...row,
      days15: Number(row.days15) || 0,
      days30,
      pctDecimal,
      pctDisplay: (pctDecimal * 100).toFixed(1) + "%",
    };
    rowsByRowNumber[row.row] = item;
    return item;
  });

  return {
    rows: computedRows,
    rowsByRowNumber,
    totalDays15,
    totalDays30,
  };
}

/**
 * Calcula una hoja de receta individual (ej. H. RES, TOSTONES RELLENOS, ALAS P):
 * - Costos Directos, Costos Indirectos proporcionales y Gastos Mensuales proporcionales
 * - Egreso Mensual (B24) y Egreso por Producto (F24)
 * - 4 Escenarios de Precio de Venta por margen (30%, 25%, 20% y margen editable)
 */
export function calculateRecipeSheet(recipe, porcentajesInfo) {
  if (!recipe) return null;

  const linkedPctRow = recipe.porcentajesRow
    ? porcentajesInfo?.rowsByRowNumber?.[recipe.porcentajesRow]
    : null;

  const batchQty =
    recipe.batchLinkedToPorcentajes && linkedPctRow
      ? Number(linkedPctRow.days30) || 0
      : Number(recipe.batchQty) || 0;

  const pctDecimal = linkedPctRow ? linkedPctRow.pctDecimal : 0;
  const pctPercent = pctDecimal * 100;

  // Costos Directos (B7:D19)
  const ingredients = (recipe.ingredients || []).map((ing) => {
    const unitCost = Number(ing.unitCost) || 0;
    const totalCost = unitCost * batchQty;
    return {
      ...ing,
      unitCost,
      totalCost,
    };
  });

  const totalDirectUnit = ingredients.reduce((acc, i) => acc + i.unitCost, 0);
  const totalDirectBatch = ingredients.reduce((acc, i) => acc + i.totalCost, 0);

  // Costos Indirectos (F7:I10)
  const workers = (recipe.workers || []).map((w) => ({
    ...w,
    amount: Number(w.amount) || 0,
  }));
  const totalWorkers = workers.reduce((acc, w) => acc + w.amount, 0);
  const proportionalWorkers = totalWorkers * pctDecimal;

  // Gastos Mensuales (F13:I20)
  const monthlyExpenses = (recipe.monthlyExpenses || []).map((e) => ({
    ...e,
    amount: Number(e.amount) || 0,
  }));
  const totalMonthlyExpenses = monthlyExpenses.reduce((acc, e) => acc + e.amount, 0);
  const proportionalExpenses = totalMonthlyExpenses * pctDecimal;

  // Egreso Mensual (B24) & Egreso por Producto (F24)
  const egresoMensual = totalDirectBatch + proportionalWorkers + proportionalExpenses;
  const egresoPorProducto = batchQty > 0 ? egresoMensual / batchQty : totalDirectUnit;

  // 4 Escenarios fijos de Ganancia (30%, 25%, 20%, y customMarginPercent ej. 35%)
  const customMargin = Number(recipe.customMarginPercent) || 35;
  const calcPrice = (marginPct) => {
    const m = Math.min(Math.max(Number(marginPct) || 0, 0), 99) / 100;
    return egresoPorProducto / (1 - m);
  };

  return {
    batchQty,
    pctDecimal,
    pctPercent,
    ingredients,
    totalDirectUnit,
    totalDirectBatch,
    workers,
    totalWorkers,
    proportionalWorkers,
    monthlyExpenses,
    totalMonthlyExpenses,
    proportionalExpenses,
    egresoMensual,
    egresoPorProducto,
    scenarios: [
      { id: "m30", marginPercent: 30, price: calcPrice(30), editable: false },
      { id: "m25", marginPercent: 25, price: calcPrice(25), editable: false },
      { id: "m20", marginPercent: 20, price: calcPrice(20), editable: false },
      { id: "mCustom", marginPercent: customMargin, price: calcPrice(customMargin), editable: true },
    ],
  };
}

/**
 * Calcula la hoja PRECIOS (sheet33):
 * Para cada fila toma el Egreso por Producto (F24) de su hoja de receta vinculada
 * y calcula: PRECIO = F24 / (1 - GANANCIAS)
 */
export function calculatePreciosTable(preciosRows, recipesMap, porcentajesInfo) {
  const computedRows = preciosRows.map((row) => {
    const recipe = recipesMap[row.recipeSheet];
    const recipeCalc = recipe ? calculateRecipeSheet(recipe, porcentajesInfo) : null;
    const unitCostF24 = recipeCalc ? recipeCalc.egresoPorProducto : 0;
    const gainPct = Number(row.gainPercent) || 0;
    const gainDecimal = Math.min(Math.max(gainPct, 0), 99) / 100;
    const officialPrice = gainDecimal < 1 ? unitCostF24 / (1 - gainDecimal) : unitCostF24;

    return {
      ...row,
      gainPercent: gainPct,
      unitCostF24,
      officialPrice,
    };
  });

  const avgGainPercent =
    computedRows.length > 0
      ? computedRows.reduce((acc, r) => acc + r.gainPercent, 0) / computedRows.length
      : 0;
  const avgGainDecimal = avgGainPercent / 100;

  return {
    rows: computedRows,
    avgGainPercent,
    avgGainDecimal,
  };
}

/**
 * Calcula la hoja CALCULADORA (sheet34):
 * - PRECIO (E_r) = PRECIOS!E_r (officialPrice)
 * - TOTAL (F_r) = VENTAS (D_r) * PRECIO (E_r)
 * - GANANCIA (H_r) = TOTAL (F_r) * PRECIOS!D3 (avgGainDecimal)
 * - GASTOS (G_r) = TOTAL (F_r) - GANANCIA (H_r)
 */
export function calculateCalculadoraTable(preciosInfo, salesByRow) {
  const avgGainDecimal = preciosInfo.avgGainDecimal || 0;

  const rows = preciosInfo.rows.map((pRow) => {
    const ventas = Number(salesByRow[pRow.row] ?? 0) || 0;
    const precio = pRow.officialPrice || 0;
    const total = ventas * precio;
    const ganancia = total * avgGainDecimal;
    const gastos = total - ganancia;

    return {
      row: pRow.row,
      name: pRow.name,
      recipeSheet: pRow.recipeSheet,
      ventas,
      precio,
      total,
      gastos,
      ganancia,
    };
  });

  const totalVentasUnidades = rows.reduce((acc, r) => acc + r.ventas, 0);
  const totalIngresos = rows.reduce((acc, r) => acc + r.total, 0);
  const totalCostos = rows.reduce((acc, r) => acc + r.gastos, 0);
  const totalGanancias = rows.reduce((acc, r) => acc + r.ganancia, 0);

  return {
    rows,
    totalVentasUnidades,
    totalIngresos,
    totalCostos,
    totalGanancias,
    avgGainPercent: preciosInfo.avgGainPercent,
  };
}
