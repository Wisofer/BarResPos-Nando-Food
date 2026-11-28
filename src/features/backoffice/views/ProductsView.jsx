import { BackofficePageShell, BackofficeStatCardsListSkeleton } from "../components/Skeletons.jsx";
import { GlobalMovementsModal, ProductHistoryModal } from "../components/inventory/InventoryHistoryModals.jsx";
import { ProductFormModal } from "../components/inventory/ProductFormModal.jsx";
import { ProductGrid } from "../components/inventory/ProductGrid.jsx";
import { ProductList } from "../components/inventory/ProductList.jsx";
import { ProductsToolbar } from "../components/inventory/ProductsToolbar.jsx";
import { StockMovementModal } from "../components/inventory/StockMovementModal.jsx";
import { ConfirmModal } from "../../../components/ui/ConfirmModal.jsx";
import { ProductCategoriesView } from "./ProductCategoriesView.jsx";
import { useProductsInventory } from "../hooks/useProductsInventory.js";

export function ProductsView({ currencySymbol = "C$" }) {
  const inv = useProductsInventory();

  if (inv.loading) {
    return <BackofficeStatCardsListSkeleton listRows={8} />;
  }

  if (inv.categoriesScreen) {
    return (
      <ProductCategoriesView
        onBackToProducts={() => inv.setCategoriesScreen(false)}
        onOpenProducts={inv.handleOpenProductsFromCategories}
        onCategoriesMutated={inv.reloadCategoriesOnly}
      />
    );
  }

  return (
    <BackofficePageShell maxWidth="7xl" className="min-w-0 space-y-4 pb-6">
      {inv.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {inv.error}
        </div>
      )}

      <h1 className="text-xl font-extrabold tracking-tight text-slate-800 sm:text-2xl">
        Inventario de productos
      </h1>

      <ProductsToolbar
        search={inv.search}
        setSearch={inv.setSearch}
        selectedCategory={inv.selectedCategory}
        categories={inv.categories}
        onCategoryChange={inv.onCategoryChange}
        openCreate={inv.openCreate}
        openStockModal={inv.openStockModal}
        openGlobalMovements={inv.openGlobalMovements}
        exportProductsExcel={inv.exportProductsExcel}
        saving={inv.saving}
        onOpenCategories={() => inv.setCategoriesScreen(true)}
        viewMode={inv.viewMode}
        toggleViewMode={inv.toggleViewMode}
      />

      {inv.viewMode === "list" ? (
        <ProductList
          products={inv.filteredProducts}
          currencySymbol={currencySymbol}
          openEdit={inv.openEdit}
          openProductHistory={inv.openProductHistory}
          setConfirmAction={inv.setConfirmAction}
        />
      ) : (
        <ProductGrid
          products={inv.filteredProducts}
          currencySymbol={currencySymbol}
          openEdit={inv.openEdit}
          openProductHistory={inv.openProductHistory}
          setConfirmAction={inv.setConfirmAction}
        />
      )}

      {inv.modalOpen && (
        <ProductFormModal
          saving={inv.saving}
          form={inv.form}
          setForm={inv.setForm}
          onSubmit={inv.saveProduct}
          onRequestClose={() => {
            inv.setModalOpen(false);
            inv.setImageUploadFile(null);
          }}
          categories={inv.categories}
          providers={inv.providers}
          imageUploadFile={inv.imageUploadFile}
          setImageUploadFile={inv.setImageUploadFile}
          currencySymbol={currencySymbol}
        />
      )}

      <StockMovementModal
        stockModalOpen={inv.stockModalOpen}
        setStockModalOpen={inv.closeStockModal}
        saving={inv.saving}
        stockModalLoading={inv.stockModalLoading}
        stockMode={inv.stockMode}
        submitStockAction={inv.submitStockAction}
        stockProductQuery={inv.stockProductQuery}
        setStockProductQuery={inv.setStockProductQuery}
        stockSuggestOpen={inv.stockSuggestOpen}
        setStockSuggestOpen={inv.setStockSuggestOpen}
        stockSuggestBlurTimerRef={inv.stockSuggestBlurTimerRef}
        stockAutocompleteList={inv.stockAutocompleteList}
        selectedStockProduct={inv.selectedStockProduct}
        stockForm={inv.stockForm}
        setStockForm={inv.setStockForm}
        providers={inv.providers}
        currencySymbol={currencySymbol}
        stockModalProductCount={inv.stockModalProductCount}
      />

      <GlobalMovementsModal
        open={inv.movementModalOpen}
        onClose={() => inv.setMovementModalOpen(false)}
        movementRows={inv.movementRows}
        productListForLabel={inv.movementLabelProductList}
      />

      <ProductHistoryModal
        open={inv.productHistoryModalOpen}
        onClose={() => inv.setProductHistoryModalOpen(false)}
        historyRows={inv.historyRows}
        selectedProductName={inv.selectedProductName}
      />

      <ConfirmModal
        open={inv.confirmAction.open}
        onClose={() => inv.setConfirmAction({ open: false, type: "", id: null, name: "" })}
        onConfirm={async () => {
          if (inv.confirmAction.type === "product" && inv.confirmAction.id) {
            await inv.removeProduct(inv.confirmAction.id);
          }
        }}
        title="Confirmar eliminación"
        message={
          inv.confirmAction.type === "product"
            ? `¿Eliminar producto "${inv.confirmAction.name}"?`
            : "¿Confirmas esta acción?"
        }
        confirmLabel="Eliminar"
        variant="danger"
        loading={inv.saving}
      />
    </BackofficePageShell>
  );
}
