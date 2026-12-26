import type { BedType } from '../../../../types/Bed/Bed';
import type { BedShape } from '../../../../types/Bed/BedShape';
import type { BedPosition } from '../../../../types/Location/LocationLayout';
import type { BedGridLayerKey } from '../../visualizer/utils/bedGridConfig';

export const LAYOUT_MODES = {
  read: 'read',
  position: 'position',
  plants: 'plants'
} as const;

export type LayoutMode = (typeof LAYOUT_MODES)[keyof typeof LAYOUT_MODES];

export const ITEM_KINDS = {
  none: 'none',
  bed: 'bed',
  greenhouse: 'greenhouse'
} as const;

export type ItemKind = (typeof ITEM_KINDS)[keyof typeof ITEM_KINDS];

export type GridLayerKey = BedGridLayerKey;

export interface ResolvedBed {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape: BedShape;
  readonly bedType?: BedType;
  readonly position: BedPosition;
  readonly rotation: number;
}

export interface DraftPlacement {
  readonly position: BedPosition | null;
  readonly rotation: number;
}

export interface GreenhouseMeta {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
}

export interface ResolvedGreenhouse extends GreenhouseMeta {
  readonly position: BedPosition;
  readonly rotation: number;
}
