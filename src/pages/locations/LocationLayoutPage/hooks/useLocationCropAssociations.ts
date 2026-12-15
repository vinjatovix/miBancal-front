import { useMemo } from 'react';

import type {
  ActiveAssociationLink,
  AssociationCropPoint,
  BotanicalRelationIndex,
  CropAssociationEngineOptions
} from '../../../../components/beds/associations/types/cropAssociationTypes';
import { buildBotanicalRelationIndex } from '../../../../components/beds/associations/utils/botanicalRelationIndex';
import {
  computeActiveAssociationLinks,
  transformLocalToGlobal
} from '../../../../components/beds/associations/utils/cropAssociationGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { isLivingGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { LayoutCatalogStatus } from './layoutCatalogQueries';
import { withCatalogTaxonomy } from './layoutCatalogTaxonomy';
import { useLayoutPlantCatalog } from './useLayoutPlantCatalog';
import { useLayoutPlantRelations } from './useLayoutPlantRelations';

export interface LocationCropAssociationsResult extends LayoutCatalogStatus {
  readonly links: readonly ActiveAssociationLink[];
  readonly relationIndex: BotanicalRelationIndex;
}

function toGlobalCropPoint(
  bed: ResolvedBed,
  crop: CropPlacementItem
): AssociationCropPoint {
  const globalPos = transformLocalToGlobal(
    crop.position.x,
    crop.position.y,
    bed.position.x,
    bed.position.y,
    bed.rotation
  );
  return {
    id: crop.id,
    plantId: crop.plantId,
    bedId: bed.id,
    commonName: crop.commonName,
    scientificName: crop.scientificName,
    familyId: crop.familyId,
    genus: crop.genus,
    x: globalPos.x,
    y: globalPos.y,
    vitalRadius: crop.vitalRadius,
    growthStatus: crop.growthStatus
  };
}

function isAssociationCandidate(point: AssociationCropPoint): boolean {
  return (
    point.growthStatus === undefined || isLivingGrowthStatus(point.growthStatus)
  );
}

function toGlobalCropPoints(
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
): readonly AssociationCropPoint[] {
  return beds.flatMap((bed) =>
    (cropsByBed.get(bed.id) ?? []).map((crop) => toGlobalCropPoint(bed, crop))
  );
}

export function useLocationCropAssociations(
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  options?: CropAssociationEngineOptions
): LocationCropAssociationsResult {
  const cropPoints = useMemo(
    () => toGlobalCropPoints(beds, cropsByBed),
    [beds, cropsByBed]
  );
  const plantIds = useMemo(
    () => cropPoints.map((point) => point.plantId),
    [cropPoints]
  );

  const catalog = useLayoutPlantCatalog(plantIds);
  const relations = useLayoutPlantRelations(plantIds, catalog.plantsById);
  const isLoading = catalog.isLoading || relations.isLoading;
  const classifiedPoints = useMemo(
    () => withCatalogTaxonomy(cropPoints, catalog.plantsById),
    [cropPoints, catalog.plantsById]
  );

  const relationIndex = useMemo(
    () =>
      buildBotanicalRelationIndex(
        relations.relations,
        classifiedPoints,
        isLoading
      ),
    [relations.relations, classifiedPoints, isLoading]
  );

  const links = useMemo(
    () =>
      computeActiveAssociationLinks({
        crops: classifiedPoints.filter(isAssociationCandidate),
        relationIndex,
        options
      }),
    [classifiedPoints, relationIndex, options]
  );

  return {
    links,
    relationIndex,
    isLoading,
    isError: relations.isError,
    error: relations.error,
    retry: relations.retry
  };
}
