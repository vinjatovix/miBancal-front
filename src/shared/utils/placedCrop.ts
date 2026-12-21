import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../types/PlantInstance/plantPlacementTypes';

export function isPlacedCrop(
  crop: UnplacedCrop | CropPlacementItem
): crop is CropPlacementItem {
  return 'position' in crop;
}
