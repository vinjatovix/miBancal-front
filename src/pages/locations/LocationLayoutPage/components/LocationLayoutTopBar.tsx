import type { JSX } from 'react';

import SnapToggle from '../../../../components/beds/layout/SnapToggle';
import PlantingToolSelector from '../../../../components/beds/visualizer/PlantingToolSelector';
import type { LayoutMode } from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import AddGreenhouseButton from './AddGreenhouseButton';
import type { PlantingToolMode } from '../../../../types/PlantInstance/brushSelectionTypes';
import LayoutKeyboardHelp from './LayoutKeyboardHelp';
import LayoutModeSegmentedControl from './LayoutModeSegmentedControl';
import LayoutTopBar from './LayoutTopBar';

export interface LocationLayoutTopBarProps {
  readonly mode: LayoutMode;
  readonly onModeChange: (mode: LayoutMode) => void;
  readonly isPlanting: boolean;
  readonly isPosition: boolean;
  readonly toolMode: PlantingToolMode;
  readonly onSelectToolMode: (mode: PlantingToolMode) => void;
  readonly isSavingPlacement: boolean;
  readonly hasPlantingChanges: boolean;
  readonly pendingPlantingCount: number;
  readonly onSavePlanting: () => void;
  readonly onDiscardPlanting: () => void;
  readonly hasPositionChanges: boolean;
  readonly isSavingPosition: boolean;
  readonly onSavePosition: () => void;
  readonly onDiscardPosition: () => void;
  readonly gridSnapEnabled: boolean;
  readonly onToggleGridSnap: () => void;
  readonly neighborSnapEnabled: boolean;
  readonly onToggleNeighborSnap: () => void;
  readonly onExportPdf: () => void;
  readonly exportDisabled?: boolean;
  readonly onCreateBed?: () => void;
  readonly onAddGreenhouse?: () => void;
  readonly isMobile?: boolean;
}

function resolveSavePlantingLabel(
  isSaving: boolean,
  hasChanges: boolean,
  pendingCount: number
): string {
  if (isSaving) return t('bed.placement.saving');
  if (!hasChanges) return t('bed.placement.save_changes');
  return t('bed.placement.save_changes_count', {
    count: String(pendingCount)
  });
}

export default function LocationLayoutTopBar({
  mode,
  onModeChange,
  isPlanting,
  isPosition,
  toolMode,
  onSelectToolMode,
  isSavingPlacement,
  hasPlantingChanges,
  pendingPlantingCount,
  onSavePlanting,
  onDiscardPlanting,
  hasPositionChanges,
  isSavingPosition,
  onSavePosition,
  onDiscardPosition,
  gridSnapEnabled,
  onToggleGridSnap,
  neighborSnapEnabled,
  onToggleNeighborSnap,
  onExportPdf,
  exportDisabled = false,
  onCreateBed,
  onAddGreenhouse,
  isMobile = false
}: LocationLayoutTopBarProps): JSX.Element {
  return (
    <LayoutTopBar
      leftZone={
        <LayoutModeSegmentedControl mode={mode} onChange={onModeChange} />
      }
      centerZone={
        isPlanting ? (
          <PlantingToolSelector
            activeMode={toolMode}
            onSelectMode={onSelectToolMode}
            disabled={isSavingPlacement}
          />
        ) : null
      }
      rightZone={
        <>
          {isPlanting && (
            <div className="location-layout-page__save-actions">
              <Button
                variant="secondary"
                size="sm"
                onClick={onDiscardPlanting}
                disabled={!hasPlantingChanges || isSavingPlacement}
              >
                {t('bed.placement.discard_changes')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon="save"
                onClick={onSavePlanting}
                disabled={!hasPlantingChanges || isSavingPlacement}
              >
                {resolveSavePlantingLabel(
                  isSavingPlacement,
                  hasPlantingChanges,
                  pendingPlantingCount
                )}
              </Button>
            </div>
          )}
          {!isPlanting && (isPosition || hasPositionChanges) && (
            <div className="location-layout-page__save-actions">
              <Button
                variant="secondary"
                size="sm"
                onClick={onDiscardPosition}
                disabled={!hasPositionChanges || isSavingPosition}
              >
                {t('bed.layout.discard')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon="save"
                onClick={onSavePosition}
                disabled={!hasPositionChanges || isSavingPosition}
              >
                {isSavingPosition
                  ? t('bed.layout.saving')
                  : t('bed.layout.save')}
              </Button>
            </div>
          )}
          {isPosition && (
            <fieldset
              className="layout-snap-toggle-group"
              aria-label={t('bed.layout.snap_group_label')}
            >
              <SnapToggle
                enabled={gridSnapEnabled}
                onToggle={onToggleGridSnap}
                glyph="magnet"
                secondaryGlyph="magnet-grid"
                label={t('bed.layout.grid_snap_label')}
                shortLabel={t('bed.layout.grid_snap_short')}
                iconOnly={isMobile}
              />
              <SnapToggle
                enabled={neighborSnapEnabled}
                onToggle={onToggleNeighborSnap}
                glyph="magnet"
                secondaryGlyph="magnet-beds"
                label={t('bed.layout.neighbor_snap_label')}
                shortLabel={t('bed.layout.neighbor_snap_short')}
                iconOnly={isMobile}
              />
            </fieldset>
          )}
          {onAddGreenhouse && !isPlanting && (
            <AddGreenhouseButton
              size="sm"
              className="layout-top-bar__add-greenhouse"
              hasPositionChanges={hasPositionChanges}
              isSavingPosition={isSavingPosition}
              onAddGreenhouse={onAddGreenhouse}
            />
          )}
          {onCreateBed && !isPlanting && !isPosition && (
            <Button
              variant="primary"
              size="sm"
              className="layout-top-bar__new-bed"
              onClick={onCreateBed}
            >
              {t('bed.layout.new_bed')}
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon="description"
            onClick={onExportPdf}
            disabled={exportDisabled}
            aria-label={isMobile ? t('bed.export.button_label') : undefined}
          >
            {isMobile ? '' : t('bed.export.button_label')}
          </Button>
          <LayoutKeyboardHelp />
        </>
      }
    />
  );
}
