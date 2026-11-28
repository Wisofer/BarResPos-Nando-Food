/**
 * Barrel de compatibilidad para el módulo de Costos, Escandallos y Recetas.
 * Los datos estáticos viven en `../costs/data/*.json` y las fórmulas puras en
 * `../costs/utils/costosCalculations.js`.
 */
import INITIAL_CATEGORIES from "../costs/data/initialCategories.json";
import INITIAL_PORCENTAJES from "../costs/data/initialPorcentajes.json";
import INITIAL_RECIPES from "../costs/data/initialRecipes.json";
import INITIAL_PRECIOS from "../costs/data/initialPrecios.json";

export { INITIAL_CATEGORIES, INITIAL_PORCENTAJES, INITIAL_RECIPES, INITIAL_PRECIOS };
export {
  calculatePorcentajesTable,
  calculateRecipeSheet,
  calculatePreciosTable,
  calculateCalculadoraTable,
} from "../costs/utils/costosCalculations.js";
