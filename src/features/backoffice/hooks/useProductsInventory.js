import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PAGINATION } from "../constants/pagination.js";
import { backofficeApi } from "../services/backofficeApi.js";
import { tieneControlStock } from "../utils/inventoryMovementsView.js";
import { getInitialProductForm, getNewProductForm } from "../utils/productFormDefaults.js";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import { PROVIDERS_UPDATED_EVENT } from "../providers/constants.js";
import { resolveProductCodigoForSave } from "../utils/productCodigo.js";
import {
  parseOpcionesEspecialesFromGruposApi,
  syncOpcionesEspecialesBackend,
} from "../utils/productoOpcionesEspecialesSync.js";

const INITIAL_STOCK_FORM = {
  productoId: "",
  cantidad: "",
  costoUnitario: "",
  proveedorId: "",
  numeroFactura: "",
  subtipo: "Daño",
  cantidadNueva: "",
  observaciones: "",
};

export function useProductsInventory() {
  const snackbar = useSnackbar();
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem("pos_inventory_view_mode") || "grid";
    } catch {
      return "grid";
    }
  });

  const toggleViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem("pos_inventory_view_mode", mode);
    } catch {
      // ignore
    }
  };

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockMode, setStockMode] = useState("entrada");
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [productHistoryModalOpen, setProductHistoryModalOpen] = useState(false);
  const [categoriesScreen, setCategoriesScreen] = useState(false);
  const [movementRows, setMovementRows] = useState([]);
  const [movementProductLookup, setMovementProductLookup] = useState([]);
  const [historyRows, setHistoryRows] = useState([]);
  const [selectedProductName, setSelectedProductName] = useState("");
  const [form, setForm] = useState(getInitialProductForm);
  const [stockForm, setStockForm] = useState(INITIAL_STOCK_FORM);
  const [confirmAction, setConfirmAction] = useState({ open: false, type: "", id: null, name: "" });
  const [stockModalProducts, setStockModalProducts] = useState([]);
  const [stockProductQuery, setStockProductQuery] = useState("");
  const [stockModalLoading, setStockModalLoading] = useState(false);
  const [stockSuggestOpen, setStockSuggestOpen] = useState(false);
  const [imageUploadFile, setImageUploadFile] = useState(null);
  const stockSuggestBlurTimerRef = useRef(null);

  const closeStockModal = () => {
    setStockModalOpen(false);
    setStockSuggestOpen(false);
    if (stockSuggestBlurTimerRef.current) {
      window.clearTimeout(stockSuggestBlurTimerRef.current);
      stockSuggestBlurTimerRef.current = null;
    }
  };

  const loadProducts = async (categoriaId = selectedCategory) => {
    try {
      const data = await backofficeApi.listProductos({
        page: 1,
        pageSize: PAGINATION.PRODUCTOS_ADMIN,
        search: search || undefined,
        categoriaId: categoriaId || undefined,
        activos: true,
        incluirOpciones: true,
      });
      setProducts(Array.isArray(data?.items) ? data.items : []);
      setError("");
    } catch (e) {
      setError(e?.message || "Error al cargar productos.");
      snackbar.error(e?.message || "Error al cargar productos.");
    }
  };

  useEffect(() => {
    let mounted = true;
    Promise.all([loadProducts(""), backofficeApi.catalogoCategoriasProducto(), backofficeApi.catalogoProveedores()])
      .then(([, cat, prov]) => {
        if (!mounted) return;
        setCategories(Array.isArray(cat) ? cat : cat?.items || []);
        setProviders(Array.isArray(prov) ? prov : prov?.items || []);
      })
      .catch((e) => mounted && setError(e.message || "No se pudo cargar productos."))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onProvidersUpdated = async () => {
      try {
        const prov = await backofficeApi.catalogoProveedores();
        setProviders(Array.isArray(prov) ? prov : prov?.items || []);
      } catch {
        // silencioso
      }
    };
    window.addEventListener(PROVIDERS_UPDATED_EVENT, onProvidersUpdated);
    return () => window.removeEventListener(PROVIDERS_UPDATED_EVENT, onProvidersUpdated);
  }, []);

  const reloadCategoriesOnly = useCallback(async () => {
    try {
      const cat = await backofficeApi.catalogoCategoriasProducto();
      setCategories(Array.isArray(cat) ? cat : cat?.items || []);
    } catch (e) {
      snackbar.error(e.message || "No se pudo actualizar categorías.");
    }
  }, [snackbar]);

  const filteredProducts = useMemo(() => {
    if (!selectedCategory) return products;
    return products.filter((p) => String(p.categoriaProductoId || "") === String(selectedCategory));
  }, [products, selectedCategory]);

  const movementLabelProductList = useMemo(
    () => (movementProductLookup.length > 0 ? movementProductLookup : products),
    [movementProductLookup, products],
  );

  const stockPool = useMemo(
    () => (stockModalProducts.length > 0 ? stockModalProducts : products).filter(tieneControlStock),
    [stockModalProducts, products],
  );

  const stockAutocompleteList = useMemo(() => {
    const q = stockProductQuery.trim().toLowerCase();
    if (!q) return [];
    return stockPool
      .filter((p) =>
        `${p.nombre || ""} ${p.codigo || ""} ${String(p.categoriaProducto?.nombre ?? p.categoriaProducto ?? "")} ${String(p.categoria ?? "")}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 10);
  }, [stockPool, stockProductQuery]);

  const selectedStockProduct = useMemo(
    () => stockPool.find((p) => String(p.id) === String(stockForm.productoId)),
    [stockPool, stockForm.productoId],
  );

  const peerCodigos = useCallback(
    (excludeProductId) =>
      products
        .filter((p) => !excludeProductId || String(p.id) !== String(excludeProductId))
        .map((p) => p.codigo),
    [products],
  );

  const openCreate = () => {
    setForm(getNewProductForm({ selectedCategory, categories, providers }));
    setImageUploadFile(null);
    setModalOpen(true);
  };

  const openStockModal = async (mode) => {
    setStockMode(mode);
    setStockProductQuery("");
    setStockSuggestOpen(false);
    setStockForm({
      ...INITIAL_STOCK_FORM,
      proveedorId: providers[0]?.id != null ? String(providers[0].id) : "",
    });
    setStockModalOpen(true);
    setStockModalLoading(true);
    try {
      const data = await backofficeApi.listProductos({ page: 1, pageSize: PAGINATION.CATALOG_ALERTS, activos: true });
      setStockModalProducts((Array.isArray(data?.items) ? data.items : []).filter(tieneControlStock));
    } catch {
      setStockModalProducts(products.filter(tieneControlStock));
    } finally {
      setStockModalLoading(false);
    }
  };

  const submitStockAction = async (e) => {
    e.preventDefault();
    if (!stockForm.productoId) {
      snackbar.error("Selecciona un producto.");
      return;
    }
    if (!selectedStockProduct) {
      snackbar.error("Ese producto no tiene control de stock activo o no está en el catálogo.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (stockMode === "entrada") {
        await backofficeApi.entradaStockProducto({
          productoId: Number(stockForm.productoId),
          cantidad: Number(stockForm.cantidad),
          costoUnitario: Number(stockForm.costoUnitario || 0),
          proveedorId: stockForm.proveedorId ? Number(stockForm.proveedorId) : null,
          numeroFactura: stockForm.numeroFactura || null,
          observaciones: stockForm.observaciones || null,
        });
      } else if (stockMode === "salida") {
        await backofficeApi.salidaStockProducto({
          productoId: Number(stockForm.productoId),
          cantidad: Number(stockForm.cantidad),
          subtipo: stockForm.subtipo,
          observaciones: stockForm.observaciones || null,
        });
      } else {
        await backofficeApi.ajusteStockProducto({
          productoId: Number(stockForm.productoId),
          cantidadNueva: Number(stockForm.cantidadNueva),
          observaciones: stockForm.observaciones || null,
        });
      }
      await loadProducts(selectedCategory);
      closeStockModal();
      snackbar.success("Movimiento de inventario aplicado.");
      window.dispatchEvent(new CustomEvent("barrest-inventory-updated"));
    } catch (e2) {
      snackbar.error(e2.message || "No se pudo aplicar el movimiento.");
    } finally {
      setSaving(false);
    }
  };

  const openGlobalMovements = async () => {
    setSaving(true);
    setError("");
    try {
      const [movRes, prodRes] = await Promise.all([
        backofficeApi.movimientosProductos({ page: 1, pageSize: PAGINATION.MOVIMIENTOS }),
        backofficeApi.listProductos({ page: 1, pageSize: PAGINATION.CATALOG_ALERTS, activos: true }).catch(() => ({ items: [] })),
      ]);
      setMovementRows(Array.isArray(movRes?.items) ? movRes.items : []);
      setMovementProductLookup(Array.isArray(prodRes?.items) ? prodRes.items : []);
      setMovementModalOpen(true);
    } catch (e) {
      setError(e.message || "No se pudo cargar movimientos.");
    } finally {
      setSaving(false);
    }
  };

  const openProductHistory = async (p) => {
    setSaving(true);
    setError("");
    try {
      const data = await backofficeApi.movimientosProducto(p.id, { limite: 50 });
      setHistoryRows(Array.isArray(data?.movimientos) ? data.movimientos : []);
      setSelectedProductName(p.nombre || "Producto");
      setProductHistoryModalOpen(true);
    } catch (e) {
      setError(e.message || "No se pudo cargar historial.");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = async (id) => {
    setSaving(true);
    setError("");
    try {
      const [p, gruposRaw] = await Promise.all([
        backofficeApi.getProducto(id),
        backofficeApi.listProductoOpcionesGrupos(id).catch(() => null),
      ]);
      const parsed = parseOpcionesEspecialesFromGruposApi(gruposRaw ?? []);
      const lineas = parsed.lineas.length ? parsed.lineas : [""];
      const precios = parsed.precios?.length ? parsed.precios : lineas.map(() => "");
      const imagenes = parsed.imagenes?.length ? parsed.imagenes : lineas.map(() => "");
      setForm({
        id: p.id,
        codigo: p.codigo || "",
        nombre: p.nombre || "",
        descripcion: p.descripcion || "",
        precioVenta: p.precioVenta ?? p.PrecioVenta ?? p.precio ?? p.Precio ?? "",
        precioCompra: p.precioCompra ?? p.PrecioCompra ?? "",
        categoriaProductoId: p.categoriaProductoId || "",
        proveedorId: p.proveedorId ?? p.ProveedorId ?? "",
        stock: p.stock ?? "",
        stockMinimo: p.stockMinimo ?? "",
        controlarStock: Boolean(p.controlarStock),
        imagenUrl: p.imagenUrl ?? p.ImagenUrl ?? "",
        activo: p.activo !== false,
        opcionesEspecialesOn: lineas.some((s) => String(s || "").trim()),
        opcionesEspecialesLines: lineas,
        opcionesEspecialesPrices: precios,
        opcionesEspecialesImages: imagenes,
        opcionesEspecialesFiles: lineas.map(() => null),
        opcionesEspecialesGrupoId: parsed.grupoId,
        opcionesEspecialesReemplaza: parsed.reemplazaPrecioBase,
      });
      setImageUploadFile(null);
      setModalOpen(true);
    } catch (e) {
      setError(e.message || "No se pudo cargar el producto.");
    } finally {
      setSaving(false);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    if (form.opcionesEspecialesOn && !form.opcionesEspecialesLines.some((s) => String(s || "").trim())) {
      snackbar.error("Agrega al menos una opción especial o desactiva el interruptor.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const codigo = resolveProductCodigoForSave(form.codigo, form.nombre, peerCodigos(form.id));
      const usaPreciosPorOpcion =
        form.opcionesEspecialesOn &&
        form.opcionesEspecialesReemplaza &&
        (form.opcionesEspecialesPrices ?? []).some((p) => Number(p) > 0);
      const precioBaseEfectivo = usaPreciosPorOpcion ? 0 : Number(form.precioVenta || 0);
      const body = {
        codigo,
        nombre: form.nombre,
        descripcion: form.descripcion,
        precio: precioBaseEfectivo,
        precioVenta: precioBaseEfectivo,
        precioCompra: Number(form.precioCompra || 0),
        categoriaProductoId: Number(form.categoriaProductoId),
        ...(form.proveedorId ? { proveedorId: Number(form.proveedorId) } : {}),
        stockMinimo: Number(form.stockMinimo || 0),
        controlarStock: Boolean(form.controlarStock),
        imagenUrl: String(form.imagenUrl || "").trim() || null,
        activo: Boolean(form.activo),
        ...(form.id ? {} : { stock: Number(form.stock || 0) }),
      };
      let productId = form.id;
      if (form.id) {
        await backofficeApi.updateProducto(form.id, body);
      } else {
        const created = await backofficeApi.createProducto(body);
        productId = created?.id ?? created?.Id ?? null;
      }
      if (productId == null) throw new Error("No se obtuvo el id del producto.");

      if (imageUploadFile) await backofficeApi.subirImagenProducto(productId, imageUploadFile);

      const syncRes = await syncOpcionesEspecialesBackend(backofficeApi, productId, {
        habilitado: form.opcionesEspecialesOn,
        nombres: form.opcionesEspecialesLines,
        precios: form.opcionesEspecialesPrices ?? [],
        archivos: form.opcionesEspecialesFiles ?? [],
        grupoIdConocido: form.opcionesEspecialesGrupoId,
        reemplazaPrecioBase: form.opcionesEspecialesReemplaza,
      });
      if (!syncRes.ok && !syncRes.skipped) {
        throw new Error(syncRes.error || "No se pudieron guardar las opciones especiales.");
      }

      await loadProducts(selectedCategory);
      setModalOpen(false);
      setImageUploadFile(null);
      if (!syncRes.ok && syncRes.skipped) {
        snackbar.success(
          form.id
            ? "Producto actualizado. Las opciones no se guardaron (revisa API /opciones o permisos de admin)."
            : "Producto creado. Las opciones no se guardaron (revisa API /opciones o permisos de admin).",
        );
      } else {
        snackbar.success(form.id ? "Producto actualizado." : "Producto creado.");
      }
      window.dispatchEvent(new CustomEvent("barrest-inventory-updated"));
    } catch (e2) {
      snackbar.error(e2.message || "No se pudo guardar el producto.");
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (id) => {
    setSaving(true);
    setError("");
    try {
      await backofficeApi.deleteProducto(id);
      await loadProducts(selectedCategory);
      snackbar.success("Producto eliminado/desactivado.");
      window.dispatchEvent(new CustomEvent("barrest-inventory-updated"));
    } catch (e) {
      snackbar.error(e.message || "No se pudo eliminar el producto.");
    } finally {
      setSaving(false);
    }
  };

  const onCategoryChange = async (value) => {
    setSelectedCategory(value);
    setLoading(true);
    try {
      await loadProducts(value);
    } finally {
      setLoading(false);
    }
  };

  const exportProductsExcel = async () => {
    setSaving(true);
    setError("");
    try {
      const blob = await backofficeApi.exportProductosExcel({
        ...(selectedCategory ? { categoriaId: selectedCategory } : {}),
        ...(search ? { search } : {}),
      });
      const fileUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = fileUrl;
      a.download = `productos-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(fileUrl);
      snackbar.success("Excel de productos descargado.");
    } catch (e) {
      snackbar.error(e?.message || "No se pudo exportar productos.");
    } finally {
      setSaving(false);
    }
  };

  const handleOpenProductsFromCategories = async (categoriaId) => {
    setCategoriesScreen(false);
    const id = categoriaId ? String(categoriaId) : "";
    setSelectedCategory(id);
    try {
      await loadProducts(id);
      await reloadCategoriesOnly();
    } catch (e) {
      snackbar.error(e.message || "No se pudo cargar productos.");
    }
  };

  return {
    viewMode,
    toggleViewMode,
    categories,
    providers,
    selectedCategory,
    search,
    setSearch,
    loading,
    saving,
    error,
    modalOpen,
    setModalOpen,
    stockModalOpen,
    closeStockModal,
    stockMode,
    movementModalOpen,
    setMovementModalOpen,
    productHistoryModalOpen,
    setProductHistoryModalOpen,
    categoriesScreen,
    setCategoriesScreen,
    movementRows,
    movementLabelProductList,
    historyRows,
    selectedProductName,
    form,
    setForm,
    stockForm,
    setStockForm,
    confirmAction,
    setConfirmAction,
    stockProductQuery,
    setStockProductQuery,
    stockModalLoading,
    stockSuggestOpen,
    setStockSuggestOpen,
    imageUploadFile,
    setImageUploadFile,
    stockSuggestBlurTimerRef,
    filteredProducts,
    stockAutocompleteList,
    selectedStockProduct,
    stockModalProductCount: stockPool.length,
    reloadCategoriesOnly,
    openCreate,
    openStockModal,
    submitStockAction,
    openGlobalMovements,
    openProductHistory,
    openEdit,
    saveProduct,
    removeProduct,
    onCategoryChange,
    exportProductsExcel,
    handleOpenProductsFromCategories,
  };
}
