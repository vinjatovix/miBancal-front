import type { BedType } from '../Bed/Bed';
import type { ShapedBedSize } from '../../shared/utils/bedShape/bedShapeTypes';
import type {
  BoughtSeedling,
  Coordinates,
  CROP_END_REASONS,
  CropGrowthStatus
} from './PlantInstance';

type EndReasons = typeof CROP_END_REASONS;

export interface PlantingBed extends ShapedBedSize {
  readonly id: string;
  readonly name?: string;
  readonly bedType?: BedType;
}

export type CropGrowthStatusView = CropGrowthStatus | 'unknown';

export interface CropPlacementItem {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly commonName: string;
  readonly scientificName?: string;
  readonly position: Coordinates;
  readonly vitalRadius: number;
  readonly growthStatus: CropGrowthStatusView;
  readonly etag?: string;
  readonly version: number;
  readonly isNew?: boolean;
  readonly hasMoved?: boolean;
  readonly isJustPlaced?: boolean;
  readonly hasStatusChange?: boolean;
  readonly saveConflict?: 'offending' | 'colliding';
  readonly isTransplantSource?: boolean;
  readonly familyId?: string;
  readonly familyName?: string;
  readonly genus?: string;
  readonly sownAt?: string;
  readonly enteredAt?: string;
  readonly holeId?: string;
  readonly seedLotId?: string;
  readonly variety?: string;
  readonly notes?: string;
  readonly sownHere?: boolean;
  readonly boughtSeedling?: BoughtSeedling;
}

export interface NewCrop extends CropPlacementItem {
  readonly isNew: true;
  readonly sownAt: string;
}

export type UnplacedCrop = Omit<CropPlacementItem, 'position'>;

export interface CropRetirement {
  readonly reason: EndReasons['harvested' | 'dead' | 'thinned'];
  readonly endedAt: string;
}

export type SeedThinning =
  | { readonly reason: EndReasons['thinned']; readonly endedAt: string }
  | { readonly reason: EndReasons['notGerminated'] };

export type ConfirmedCropRemoval = CropRetirement | SeedThinning;

export interface LayoutCreateInput {
  readonly bedId: string;
  readonly plantId: string;
  readonly commonName: string;
  readonly scientificName?: string;
  readonly vitalRadius: number;
  readonly position: Coordinates;
  readonly sownAt: string;
  readonly holeId?: string;
  readonly seedLotId?: string;
  readonly variety?: string;
  readonly sownHere?: true;
  readonly boughtSeedling?: BoughtSeedling;
}

export type CropRemoval =
  { readonly reason: EndReasons['mistake'] } | ConfirmedCropRemoval;

export type CropRemovals = ReadonlyMap<string, CropRemoval>;

export interface SpatialCollision {
  readonly cropIdA: string;
  readonly cropIdB: string;
  readonly distance: number;
  readonly requiredDistance: number;
}

export interface PerimeterEvaluation {
  readonly cropId: string;
  readonly isCenterInside: boolean;
  readonly isOverflowing: boolean;
  readonly overflowEdges: {
    readonly left: boolean;
    readonly right: boolean;
    readonly top: boolean;
    readonly bottom: boolean;
  };
}

export interface BedPlacementDraft {
  readonly bedId: string;
  readonly initialCrops: readonly CropPlacementItem[];
  readonly currentCrops: readonly CropPlacementItem[];
  readonly pendingCreations: readonly CropPlacementItem[];
  readonly pendingUpdates: readonly CropPlacementItem[];
  readonly pendingDeletions: readonly CropPlacementItem[];
  readonly selectedCropId: string | null;
  readonly collisions: readonly SpatialCollision[];
  readonly perimeterWarnings: ReadonlySet<string>;
  readonly hasChanges: boolean;
  readonly isSaving: boolean;
  readonly saveError: string | null;
}
