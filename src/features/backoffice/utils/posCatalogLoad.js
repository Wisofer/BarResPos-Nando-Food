const CATALOG_TTL_MS = 120_000;

let cachedCatalog = null;
let cachedPageSize = null;
let cachedAt = 0;
let inFlightPromise = null;

export function invalidatePosCatalogCache() {
  cachedCatalog = null;
  cachedPageSize = null;
  cachedAt = 0;
}

if (typeof window !== "undefined") {
  window.addEventListener("barrest-inventory-updated", invalidatePosCatalogCache);
}

/**
 * Catálogo POS con opciones (productos activos + categorías).
 * Cachea en memoria (2 min) para que abrir mesas y delivery en tablets sea instantáneo.
 * @param {object} api — típicamente `backofficeApi`
 * @param {number} pageSize — ej. `PAGINATION.POS_PRODUCTOS`
 * @param {{ forceRefresh?: boolean }} [options]
 */
export async function fetchPosProductosYCategorias(api, pageSize, { forceRefresh = false } = {}) {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedCatalog &&
    cachedPageSize === pageSize &&
    now - cachedAt < CATALOG_TTL_MS
  ) {
    return cachedCatalog;
  }

  if (!forceRefresh && inFlightPromise && cachedPageSize === pageSize) {
    return inFlightPromise;
  }

  cachedPageSize = pageSize;
  inFlightPromise = Promise.all([
    api.listProductos({
      page: 1,
      pageSize,
      activos: true,
      incluirOpciones: true,
    }),
    api.catalogoCategoriasProducto(),
  ])
    .then(([productsData, categoriesData]) => {
      const products = Array.isArray(productsData?.items) ? productsData.items : [];
      const allCategories = Array.isArray(categoriesData) ? categoriesData : categoriesData?.items || [];
      const categories = allCategories.filter((c) => (c.activo ?? c.Activo) !== false);
      const result = { products, categories };
      cachedCatalog = result;
      cachedAt = Date.now();
      return result;
    })
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}
