import { useMemo, useState } from 'react';

import { plannedDayText } from '../../../../components/beds/layout/cropNodeStatus';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type {
  ActiveAssociationLink,
  AssociationFilterMode
} from '../../../../components/beds/associations/types/cropAssociationTypes';
import { useLocalToday } from '../../../../shared/hooks/useLocalToday';
import { plannedHoleDayOf } from '../../../../shared/utils/plannedCrop';
import { groupHoleMarks } from '../../../../shared/utils/sowingHole/holeMarks';
import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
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

function findInspectedCrops(
  cropId: string,
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
): readonly CropPlacementItem[] {
  const isInspected = (crop: CropPlacementItem) => crop.id === cropId;
  for (const bed of beds) {
    const crops = cropsByBed.get(bed.id) ?? [];
    const inspected = crops.filter(isInspected);
    if (inspected.length === 0) continue;
    if (!groupsByHole(bed)) return inspected;
    const mark = groupHoleMarks(crops).marks.find((hole) =>
      hole.crops.some(isInspected)
    );
    return mark?.crops ?? inspected;
  }
  return [];
}

function findPlannedText(
  cropId: string,
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  today: string
): string | null {
  const crops = findInspectedCrops(cropId, beds, cropsByBed);
  const day = plannedHoleDayOf(crops, today);
  return day === null ? null : plannedDayText(day, today);
}

export function useCropAssociationInspection(
  beds: readonly ResolvedBed[],
  associationCropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
) {
  const today = useLocalToday();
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

  const inspectedPlannedText = useMemo(
    () =>
      inspectedCropId
        ? findPlannedText(inspectedCropId, beds, associationCropsByBed, today)
        : null,
    [inspectedCropId, beds, associationCropsByBed, today]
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
    inspectedCropName,
    inspectedPlannedText
  };
}
