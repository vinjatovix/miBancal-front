import { useId, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/transplant';
import { tValue } from '../../../i18n/core/tValue';
import type { CropGrowthStatusView } from '../../../types/PlantInstance/plantPlacementTypes';

import './unplacedCropsPanel.css';

export interface UnplacedCropsPanelCrop {
  readonly id: string;
  readonly plantName: string;
  readonly status: CropGrowthStatusView;
}

export interface UnplacedCropsPanelGroup {
  readonly bedId: string;
  readonly bedName: string;
  readonly crops: readonly UnplacedCropsPanelCrop[];
}

export interface UnplacedCropsPanelProps {
  readonly groups: readonly UnplacedCropsPanelGroup[];
  readonly selectedIds: ReadonlySet<string>;
  readonly onSelect: (cropId: string) => void;
  readonly onPlace: (cropId: string) => void;
  readonly placingCropId?: string | null;
  readonly placeDisabled?: boolean;
  readonly selectDisabled?: boolean;
}

export default function UnplacedCropsPanel({
  groups,
  selectedIds,
  onSelect,
  onPlace,
  placingCropId = null,
  placeDisabled = false,
  selectDisabled = false
}: UnplacedCropsPanelProps): JSX.Element | null {
  const titleId = useId();
  const visibleGroups = groups.filter((group) => group.crops.length > 0);
  if (visibleGroups.length === 0) return null;

  return (
    <section className="unplaced-crops-panel" aria-labelledby={titleId}>
      <h2 id={titleId} className="unplaced-crops-panel__title">
        {t('transplant.unplaced.title')}
      </h2>
      {visibleGroups.map((group) => (
        <fieldset key={group.bedId} className="unplaced-crops-panel__group">
          <legend className="unplaced-crops-panel__bed">{group.bedName}</legend>
          <ul className="unplaced-crops-panel__list">
            {group.crops.map((crop) => (
              <li key={crop.id} className="unplaced-crops-panel__crop">
                <span className="unplaced-crops-panel__name">
                  {crop.plantName}
                </span>
                <span className="unplaced-crops-panel__status">
                  {tValue('bed.placement.growthStatusValues', crop.status)}
                </span>
                <span className="unplaced-crops-panel__actions">
                  <button
                    type="button"
                    className="unplaced-crops-panel__button"
                    aria-pressed={selectedIds.has(crop.id)}
                    disabled={selectDisabled}
                    onClick={() => onSelect(crop.id)}
                  >
                    {t('transplant.unplaced.select', { plant: crop.plantName })}
                  </button>
                  <button
                    type="button"
                    className="unplaced-crops-panel__button"
                    aria-pressed={placingCropId === crop.id}
                    disabled={placeDisabled}
                    onClick={() => onPlace(crop.id)}
                  >
                    {t('transplant.unplaced.place', { plant: crop.plantName })}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
    </section>
  );
}
