import type { LogCropGroup } from './logGarden';
import { isCropInBedOnDate } from './cropDateFilter';

export interface CropSetSections {
  readonly active: readonly LogCropGroup[];
  readonly retired: readonly LogCropGroup[];
  readonly all: readonly LogCropGroup[];
}

function groupsInBedOnDate(
  groups: readonly LogCropGroup[],
  date: string,
  bedId: string
): readonly LogCropGroup[] {
  return groups
    .filter((group) => group.bedId === bedId)
    .map((group) => ({
      ...group,
      crops: group.crops.filter((crop) => isCropInBedOnDate(crop, date, bedId))
    }))
    .filter((group) => group.crops.length > 0);
}

export function withoutPlannedCrops(
  groups: readonly LogCropGroup[],
  today: string
): readonly LogCropGroup[] {
  return groups
    .map((group) => ({
      ...group,
      crops: group.crops.filter((crop) => crop.enteredAt <= today)
    }))
    .filter((group) => group.crops.length > 0);
}

export function buildCropSetSections(
  activeGroups: readonly LogCropGroup[],
  retiredGroups: readonly LogCropGroup[],
  date: string,
  bedId: string
): CropSetSections {
  const active = groupsInBedOnDate(activeGroups, date, bedId);
  const retired = groupsInBedOnDate(retiredGroups, date, bedId);
  return { active, retired, all: [...active, ...retired] };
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
