import type { BedType } from '../../../../types/Bed/Bed';
import type { BedShape } from '../../../../types/Bed/BedShape';
import type { BedPosition } from '../../../../types/Location/LocationLayout';
import type { BedGridLayerKey } from '../../visualizer/utils/bedGridConfig';

export type LayoutMode = 'read' | 'position' | 'plants';

export type { PlantingToolMode } from '../../../../types/PlantInstance/brushSelectionTypes';

export type GridLayerKey = BedGridLayerKey;

export interface AnchorPoint {
  readonly x: number;
  readonly y: number;
}

export type FloatingAnchorKind = 'bed' | 'crops';

export interface FloatingActionAnchor {
  readonly point: AnchorPoint | null;
  readonly kind: FloatingAnchorKind | null;
}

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
