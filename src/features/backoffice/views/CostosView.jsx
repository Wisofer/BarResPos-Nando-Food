import { useCallback } from "react";
import { BackofficePageShell } from "../components/Skeletons.jsx";
import { ConfirmModal } from "../../../components/ui/ConfirmModal.jsx";
import { useSnackbar } from "../../../contexts/SnackbarContext.jsx";
import CostosHomeMenu from "../costs/CostosHomeMenu";
import CostosSubMenu from "../costs/CostosSubMenu";
import CostosRecipeSheet from "../costs/CostosRecipeSheet";
import CostosPorcentajesSheet from "../costs/CostosPorcentajesSheet";
import CostosPreciosSheet from "../costs/CostosPreciosSheet";
import CostosCalculadoraSheet from "../costs/CostosCalculadoraSheet";
import { CostosPinGate } from "../costs/CostosPinGate.jsx";
import { CostosPinModal } from "../costs/CostosPinModal.jsx";
import { CostosTopBar } from "../costs/CostosTopBar.jsx";
import { useCostosPin } from "../costs/hooks/useCostosPin.js";
import { useCostosState } from "../costs/hooks/useCostosState.js";

export function CostosView({ showMessage }) {
  const snackbar = useSnackbar();
  const notify = useCallback(
    (msg, variant = "info") => {
      if (showMessage) {
        showMessage(msg, variant);
        return;
      }
      if (variant === "success") snackbar.success(msg);
      else if (variant === "error") snackbar.error(msg);
      else snackbar.info(msg);
    },
    [showMessage, snackbar],
  );

  const pin = useCostosPin(notify);
  const state = useCostosState({ notify, onConfigsLoaded: pin.hydrateFromConfigs });

  if (!pin.pinUnlocked) {
    return (
      <CostosPinGate
        hasCustomCostosPin={pin.hasCustomCostosPin}
        configuredPin={pin.configuredPin}
        pinInput={pin.pinInput}
        setPinInput={pin.setPinInput}
        pinError={pin.pinError}
        setPinError={pin.setPinError}
        onSubmit={pin.handleUnlockSubmit}
      />
    );
  }

  return (
    <BackofficePageShell maxWidth="full" className="min-w-0 space-y-4 pb-10">
      <CostosTopBar
        screen={state.screen}
        activeCategoryObj={state.activeCategoryObj}
        fromCategoryObj={state.fromCategoryObj}
        activeRecipeObj={state.activeRecipeObj}
        hasCustomCostosPin={pin.hasCustomCostosPin}
        syncStatus={state.syncStatus}
        goHome={state.goHome}
        openCategory={state.openCategory}
        openTool={state.openTool}
        requestClearAll={state.requestClearAll}
        handleResetToFactoryExcel={state.handleResetToFactoryExcel}
        onOpenPinModal={pin.openPinModal}
        onLock={() => pin.setPinUnlocked(false)}
        handleSaveManual={state.handleSaveManual}
      />

      {state.screen.type === "home" && (
        <CostosHomeMenu
          categories={state.categories}
          recipes={state.recipes}
          porcentajesInfo={state.porcentajesInfo}
          preciosInfo={state.preciosInfo}
          calculadoraInfo={state.calculadoraInfo}
          onOpenSubmenu={state.openCategory}
          onOpenRecipe={state.openRecipe}
          onOpenTool={state.openTool}
          onCreateCategory={state.handleCreateCategory}
          onUpdateCategory={state.handleUpdateCategory}
          onDeleteCategory={state.requestDeleteCategory}
          onCreateRecipe={state.handleCreateRecipe}
        />
      )}

      {state.screen.type === "submenu" && (
        <CostosSubMenu
          category={state.activeCategoryObj}
          recipes={state.recipes}
          porcentajesInfo={state.porcentajesInfo}
          onBackHome={state.goHome}
          onSelectRecipe={state.openRecipe}
          onCreateRecipe={state.handleCreateRecipe}
          onDeleteRecipe={state.requestDeleteRecipe}
        />
      )}

      {state.screen.type === "recipe" && (
        <CostosRecipeSheet
          recipe={state.activeRecipeObj}
          porcentajesInfo={state.porcentajesInfo}
          officialGainPercent={state.activeRecipeOfficialPriceRow?.gainPercent ?? null}
          onBack={state.handleBackFromRecipe}
          onUpdateRecipe={state.handleUpdateRecipe}
          onUpdatePorcentajesDays30={state.handleUpdatePorcentajesDays30}
          onSyncIndirectsToAll={state.handleSyncIndirectsToAll}
          onApplyMarginToPrecios={state.handleApplyMarginToPrecios}
        />
      )}

      {state.screen.type === "porcentajes" && (
        <CostosPorcentajesSheet
          porcentajesInfo={state.porcentajesInfo}
          onBackHome={state.goHome}
          onUpdateRow={state.handleUpdatePorcentajesRow}
          onAddRow={state.handleAddPorcentajesRow}
          onImportVentasReales={state.handleImportVentasReales}
          importingVentas={state.importingVentas}
        />
      )}

      {state.screen.type === "precios" && (
        <CostosPreciosSheet
          preciosInfo={state.preciosInfo}
          onBackHome={state.goHome}
          onUpdateGainPercent={state.handleUpdateGainPercent}
          onOpenRecipe={state.openRecipe}
          posProducts={state.posProducts}
          onLinkPosProduct={state.handleLinkPosProduct}
          onApplyPrecioPos={state.handleApplyPrecioPos}
          applyingPosId={state.applyingPosId}
        />
      )}

      {state.screen.type === "calculadora" && (
        <CostosCalculadoraSheet
          calculadoraInfo={state.calculadoraInfo}
          onBackHome={state.goHome}
          onUpdateSalesQty={state.handleUpdateSalesQty}
          onResetSales={state.handleResetCalculadora}
          onLoadMonthlyGoals={state.handleLoadMonthlyGoalsToCalculadora}
        />
      )}

      <ConfirmModal
        open={state.confirmState.open}
        title={
          state.confirmState.kind === "clearAll"
            ? "Limpiar todo el módulo de Costos"
            : state.confirmState.kind === "category"
              ? "Eliminar categoría de costos"
              : "Eliminar ficha de receta"
        }
        message={
          state.confirmState.kind === "clearAll"
            ? "Se vaciarán todas las categorías, platos, porcentajes y precios para empezar desde cero. ¿Deseas continuar?"
            : state.confirmState.kind === "category"
              ? `¿Seguro que deseas eliminar la categoría «${state.confirmState.name}» y sus recetas asociadas?`
              : `¿Seguro que deseas eliminar la ficha de costos «${state.confirmState.name}»?`
        }
        confirmLabel={state.confirmState.kind === "clearAll" ? "Sí, limpiar todo" : "Sí, eliminar"}
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={state.executeConfirmedDelete}
        onClose={() =>
          state.setConfirmState({ open: false, kind: null, id: null, name: "", extraCategoryId: null })
        }
      />

      <CostosPinModal
        open={pin.pinModalOpen}
        hasCustomCostosPin={pin.hasCustomCostosPin}
        newPinInput={pin.newPinInput}
        setNewPinInput={pin.setNewPinInput}
        confirmPinInput={pin.confirmPinInput}
        setConfirmPinInput={pin.setConfirmPinInput}
        savingPin={pin.savingPin}
        onClose={() => pin.setPinModalOpen(false)}
        onSubmit={pin.handleSaveCustomPin}
      />
    </BackofficePageShell>
  );
}

export default CostosView;
