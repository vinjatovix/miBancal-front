import { useId, useRef, useState, type JSX } from 'react';

import SowingPlantBlock from '../../../../components/beds/layout/SowingPlantBlock';
import { SOWING_HOLE_BAR_VARIANTS } from '../../../../components/beds/layout/sowingHoleBarVariants';
import PlantPlacementPalette from '../../../../components/beds/visualizer/PlantPlacementPalette';
import { t } from '../../../../i18n/core/t';
import TabList from '../../../../shared/components/TabList/TabList';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import type { CropDetailsView } from '../hooks/cropDetails/cropDetailsView';
import {
  isCatalogLocked,
  isTransplanting
} from '../hooks/interaction/interactionView';
import { planFieldLock } from '../hooks/interaction/planFieldLock';
import type { NameOf } from '../hooks/layoutConflictMessages';
import {
  PLANTING_PANEL_VIEWS,
  plantingPanelViewOf
} from '../hooks/plantingPanelView';
import { settledHoleOf } from '../hooks/settledHole';
import type { SowingSurfaces } from '../hooks/sowingSurfaces';
import { unplacedTotal } from '../hooks/unplacedGroups';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import { usePanelViewFocus } from '../hooks/usePanelViewFocus';
import CropDetailsCardContainer from './CropDetailsCardContainer';
import NewCropFields from './NewCropFields';
import SowingHoleBarContainer from './SowingHoleBarContainer';
import SowingHolePanelContainer from './SowingHolePanelContainer';
import UnplacedCropsPanelContainer from './UnplacedCropsPanelContainer';

import './plantingColumn.css';

const COLUMN_TABS = {
  catalog: 'catalog',
  unplaced: 'unplaced'
} as const;

type ColumnTab = (typeof COLUMN_TABS)[keyof typeof COLUMN_TABS];

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

export interface PlantingColumnProps {
  readonly surfaces: SowingSurfaces;
  readonly placement: Placement;
  readonly viewSurfaces?: LayoutViewSurfaces;
  readonly cropDetails?: CropDetailsView;
  readonly nameOfBed: NameOf;
}

function visibleHole(
  placement: Placement,
  viewSurfaces: LayoutViewSurfaces | undefined
) {
  if (isTransplanting(placement.interaction?.state)) {
    return placement.holeSelection;
  }
  return settledHoleOf({
    beds: viewSurfaces?.beds ?? [],
    crops: placement.allCrops,
    settledCropIds: placement.cropDetails.cropIds
  });
}

export default function PlantingColumn({
  surfaces,
  placement,
  viewSurfaces,
  cropDetails,
  nameOfBed
}: PlantingColumnProps): JSX.Element {
  const idPrefix = useId();
  const [openTab, setOpenTab] = useState<ColumnTab>(COLUMN_TABS.catalog);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selectedTabRef = useRef<HTMLButtonElement | null>(null);

  const state = placement.interaction?.state;
  const settledCropCount = cropDetails ? placement.cropDetails.cropIds.size : 0;
  const hole = visibleHole(placement, viewSurfaces);
  const view = plantingPanelViewOf({
    state,
    settledCropCount,
    hasHole: hole !== null
  });
  const unplacedCount = unplacedTotal(viewSurfaces?.unplacedGroups ?? []);
  const hasTabs = unplacedCount > 0;
  const visibleTab = hasTabs ? openTab : COLUMN_TABS.catalog;
  const isCatalogOpen = visibleTab === COLUMN_TABS.catalog;

  const columnFocus = usePanelViewFocus(view, {
    placing: titleRef,
    tabs: isCatalogOpen ? searchRef : selectedTabRef
  });

  const tabId = (tab: ColumnTab) => `${idPrefix}-tab-${tab}`;
  const panelId = (tab: ColumnTab) => `${idPrefix}-panel-${tab}`;
  const panelProps = (tab: ColumnTab) => ({
    id: panelId(tab),
    role: 'tabpanel',
    'aria-labelledby': tabId(tab)
  });

  const openCatalog = () => setOpenTab(COLUMN_TABS.catalog);
  const choosePlant = (plant: PlantListItem) => {
    openCatalog();
    placement.selectPalettePlant(plant);
  };
  const dragPlant = (plant: PlantListItem) => {
    openCatalog();
    placement.dragPalettePlant(plant);
  };

  return (
    <div className="planting-column" {...columnFocus}>
      {view === PLANTING_PANEL_VIEWS.placing && (
        <SowingPlantBlock
          plantName={placement.activePlantName ?? ''}
          headingRef={titleRef}
          onChangePlant={() => placement.selectPalettePlant(null)}
          dayField={<NewCropFields placement={placement} />}
        >
          {surfaces.sowingControls && (
            <SowingHoleBarContainer
              placement={placement}
              variant={SOWING_HOLE_BAR_VARIANTS.column}
            />
          )}
        </SowingPlantBlock>
      )}
      {view === PLANTING_PANEL_VIEWS.details && (
        <>
          {hole && (
            <SowingHolePanelContainer
              placement={placement}
              hole={hole}
              transplant={viewSurfaces?.transplant}
            />
          )}
          {cropDetails && settledCropCount > 0 && (
            <CropDetailsCardContainer
              details={placement.cropDetails}
              form={cropDetails.form}
              planLock={planFieldLock(state)}
              hasUnsavedChanges={placement.hasChanges}
              nameOfBed={nameOfBed}
              onUndo={placement.undo}
            />
          )}
        </>
      )}
      <div
        className="planting-column__tabs"
        hidden={view !== PLANTING_PANEL_VIEWS.tabs}
      >
        {hasTabs && (
          <TabList
            label={t('bed.placement.tabs_label')}
            tabs={[
              {
                key: COLUMN_TABS.catalog,
                content: t('bed.placement.tab_catalog')
              },
              {
                key: COLUMN_TABS.unplaced,
                content: (
                  <>
                    {t('bed.placement.tab_unplaced')}{' '}
                    <span className="planting-column__count">
                      {unplacedCount}
                    </span>
                  </>
                )
              }
            ]}
            selected={visibleTab}
            onChange={setOpenTab}
            tabId={tabId}
            panelId={panelId}
            selectedTabRef={selectedTabRef}
          />
        )}
        <div
          {...(hasTabs && panelProps(COLUMN_TABS.catalog))}
          hidden={!isCatalogOpen}
          onFocus={openCatalog}
        >
          <PlantPlacementPalette
            isOpen
            isTitleHidden={hasTabs}
            searchRef={searchRef}
            onSelectPlant={choosePlant}
            onDragPlant={dragPlant}
            onDragEnd={placement.endPaletteDrag}
            disabled={isCatalogLocked(state)}
          />
        </div>
        {hasTabs && viewSurfaces && (
          <div {...panelProps(COLUMN_TABS.unplaced)} hidden={isCatalogOpen}>
            <UnplacedCropsPanelContainer
              placement={placement}
              surfaces={viewSurfaces}
              isTitleHidden
            />
          </div>
        )}
      </div>
    </div>
  );
}
