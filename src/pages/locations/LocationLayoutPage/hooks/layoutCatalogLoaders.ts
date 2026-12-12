import {
  relationAppliesToPlant,
  type ScopeMatchSubject
} from '../../../../components/beds/associations/utils/botanicalScopeMatching';
import { getPlantRelationsForPlants } from '../../../../services/plantRelations.service';
import { getPlantsByIds } from '../../../../services/plants.service';
import { createBatchLoader } from '../../../../shared/utils/batchLoader';
import type { PlantLayoutInfo } from '../../../../types/Plants/PlantLayoutInfo';
import type { PlantRelation } from '../../../../types/Plants/PlantRelation';

export function assignRelationsToPlants(
  relations: readonly PlantRelation[],
  subjects: ReadonlyMap<string, ScopeMatchSubject>
): ReadonlyMap<string, readonly PlantRelation[]> {
  return new Map(
    [...subjects].map(([plantId, subject]) => [
      plantId,
      relations.filter((relation) => relationAppliesToPlant(relation, subject))
    ])
  );
}

export const plantLoader = createBatchLoader<void, PlantLayoutInfo>((entries) =>
  getPlantsByIds([...entries.keys()])
);

export const relationLoader = createBatchLoader<
  ScopeMatchSubject,
  readonly PlantRelation[]
>(async (subjects) =>
  assignRelationsToPlants(
    await getPlantRelationsForPlants([...subjects.keys()]),
    subjects
  )
);
