import { useMemo, useState } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type {
  ActiveAssociationLink,
  AssociationFilterMode
} from '../../../../components/beds/associations/types/cropAssociationTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { useLocationCropAssociations } from './useLocationCropAssociations';

function findCropName(
  cropId: string,
  links: readonly ActiveAssociationLink[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
): string {
  for (const link of links) {
    if (link.cropA.id === cropId) return link.cropA.commonName;
    if (link.cropB.id === cropId) return link.cropB.commonName;
  }
  for (const crops of cropsByBed.values()) {
    const found = crops.find((crop) => crop.id === cropId);
    if (found) return found.commonName;
  }
  return '';
}

export function useCropAssociationInspection(
  beds: readonly ResolvedBed[],
  associationCropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
) {
  const [showAssociations, setShowAssociations] = useState(true);
  const [associationFilterMode, setAssociationFilterMode] =
    useState<AssociationFilterMode>('all');
  const [inspectedLink, setInspectedLink] =
    useState<ActiveAssociationLink | null>(null);
  const [inspectedCropId, setInspectedCropId] = useState<string | null>(null);

  const { links, isLoading, isError, error, retry } =
    useLocationCropAssociations(beds, associationCropsByBed);

  const inspectedCropLinks = useMemo(() => {
    if (!inspectedCropId) return [];
    return links.filter(
      (link) =>
        link.cropA.id === inspectedCropId || link.cropB.id === inspectedCropId
    );
  }, [links, inspectedCropId]);

  const inspectedCropName = useMemo(
    () =>
      inspectedCropId
        ? findCropName(inspectedCropId, links, associationCropsByBed)
        : '',
    [links, inspectedCropId, associationCropsByBed]
  );

  return {
    links,
    status: { isLoading, isError, error, retry },
    showAssociations,
    toggleAssociations: () => setShowAssociations((prev) => !prev),
    associationFilterMode,
    setAssociationFilterMode,
    inspectedLink,
    setInspectedLink,
    inspectedCropId,
    setInspectedCropId,
    inspectedCropLinks,
    inspectedCropName
  };
}
