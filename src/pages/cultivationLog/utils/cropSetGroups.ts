import type { LogCropGroup } from './logGarden';
import { isCropInBedOnDate } from './cropDateFilter';

export interface CropSetSections {
  readonly active: readonly LogCropGroup[];
  readonly retired: readonly LogCropGroup[];
  readonly all: readonly LogCropGroup[];
}

function varietyOf(group: LogCropGroup): string | undefined {
  const variety = group.variety ?? group.crops[0]?.variety;
  return variety?.trim() || undefined;
}

function plantIdOf(group: LogCropGroup): string | undefined {
  return group.crops[0]?.plantId;
}

export function buildCropSetSections(
  activeGroups: readonly LogCropGroup[],
  retiredGroups: readonly LogCropGroup[],
  date: string,
  bedId: string
): CropSetSections {
  const activeOfBed = activeGroups
    .filter((group) => group.bedId === bedId)
    .map((group) => ({
      ...group,
      crops: group.crops.filter((crop) => isCropInBedOnDate(crop, date, bedId))
    }))
    .filter((group) => group.crops.length > 0);

  const retiredOfBed = retiredGroups
    .filter((group) => group.bedId === bedId)
    .map((group) => ({
      ...group,
      crops: group.crops.filter((crop) => isCropInBedOnDate(crop, date, bedId))
    }))
    .filter((group) => group.crops.length > 0);

  const mergedRetiredKeys = new Set<string>();

  const mergedActive = activeOfBed.map((activeGroup) => {
    const activePlantId = plantIdOf(activeGroup);
    const activeVariety = varietyOf(activeGroup);

    if (!activePlantId) {
      return activeGroup;
    }

    const matchingRetired = retiredOfBed.filter((retiredGroup) => {
      const retiredPlantId = plantIdOf(retiredGroup);
      const retiredVariety = varietyOf(retiredGroup);
      return (
        retiredPlantId === activePlantId && retiredVariety === activeVariety
      );
    });

    if (matchingRetired.length === 0) {
      return activeGroup;
    }

    for (const match of matchingRetired) {
      mergedRetiredKeys.add(match.key);
    }

    const additionalCrops = matchingRetired.flatMap((g) => g.crops);
    return {
      ...activeGroup,
      crops: [...activeGroup.crops, ...additionalCrops]
    };
  });

  const remainingRetired = retiredOfBed.filter(
    (group) => !mergedRetiredKeys.has(group.key)
  );

  return {
    active: mergedActive,
    retired: remainingRetired,
    all: [...mergedActive, ...remainingRetired]
  };
}

export function resolveCropSetPlants(
  activeGroups: readonly LogCropGroup[],
  retiredGroups: readonly LogCropGroup[],
  cropKey: string,
  bedId: string,
  date: string
): readonly string[] {
  const sections = buildCropSetSections(
    activeGroups,
    retiredGroups,
    date,
    bedId
  );
  const group = sections.all.find((candidate) => candidate.key === cropKey);
  return group ? group.crops.map((crop) => crop.id) : [];
}
