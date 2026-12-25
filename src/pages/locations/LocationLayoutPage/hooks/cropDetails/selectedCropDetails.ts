import type { CropDetailsStatus } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type {
  CropPlacementItem,
  NewCrop
} from '../../../../../types/PlantInstance/plantPlacementTypes';
import type {
  CropCorrections,
  CropDetailsById
} from '../layoutPlantingDraftCorrections';
import { detailedCropsOf, type DetailedCrop } from './cropDetailsOf';

export interface SelectedCropDetails {
  readonly cropIds: ReadonlySet<string>;
  readonly crops: readonly DetailedCrop[];
  readonly status: CropDetailsStatus;
  readonly error: unknown;
  readonly retry: () => void;
}

interface SelectedCropDetailsSources {
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly selection: ReadonlySet<string>;
  readonly created: readonly NewCrop[];
  readonly corrections: CropCorrections;
  readonly loaded: {
    readonly detailsById: CropDetailsById;
    readonly status: CropDetailsStatus;
    readonly error: unknown;
    readonly retry: () => void;
  };
}

export function selectedCropDetails({
  cropsByBed,
  selection,
  created,
  corrections,
  loaded
}: SelectedCropDetailsSources): SelectedCropDetails {
  const { detailsById, status, error, retry } = loaded;
  const selected = [...cropsByBed.values()]
    .flat()
    .filter((crop) => selection.has(crop.id));
  return {
    cropIds: new Set(selected.map((crop) => crop.id)),
    crops: detailedCropsOf(selected, created, detailsById, corrections),
    status,
    error,
    retry
  };
}
