import type { CorrectedField } from './layoutPlantingDraftCorrections';

export type FindCropName = (id: string) => string | undefined;

const REJECTED_FIELDS = [
  'sownAt',
  'variety',
  'notes'
] as const satisfies readonly CorrectedField[];

export type RejectedField = (typeof REJECTED_FIELDS)[number];

interface RejectedCropData {
  readonly cropName: string;
  readonly field: RejectedField;
}

type FieldErrors = Readonly<Record<string, string>> | undefined;

const REJECTED_ITEM_KEY = /^items\.(\d+)\.(\w+)$/;

export function itemIdAt(
  itemIds: readonly string[],
  index: number | undefined
): string | undefined {
  return index === undefined ? undefined : itemIds[index];
}

export function rejectedItemIds(
  errors: FieldErrors,
  itemIds: readonly string[],
  field: string
): readonly string[] {
  return Object.keys(errors ?? {}).flatMap((key) => {
    const match = REJECTED_ITEM_KEY.exec(key);
    if (match?.[2] !== field) return [];
    const itemId = itemIdAt(itemIds, Number(match[1]));
    return itemId === undefined ? [] : [itemId];
  });
}

export function findRejectedCropData(
  errors: FieldErrors,
  itemIds: readonly string[],
  findCropName: FindCropName
): RejectedCropData | null {
  for (const field of REJECTED_FIELDS) {
    for (const id of rejectedItemIds(errors, itemIds, field)) {
      const cropName = findCropName(id);
      if (cropName !== undefined) return { cropName, field };
    }
  }
  return null;
}
