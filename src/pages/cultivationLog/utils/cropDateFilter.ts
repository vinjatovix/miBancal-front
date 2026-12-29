export interface CropDateSpan {
  readonly sownAt: string;
  readonly lastKnownDay?: string;
  readonly bedId?: string;
}

export function isCropInBedOnDate(
  crop: CropDateSpan | undefined,
  date: string,
  bedId?: string
): boolean {
  if (!crop) return false;
  if (bedId !== undefined && crop.bedId !== undefined && crop.bedId !== bedId) {
    return false;
  }
  return (
    crop.sownAt <= date &&
    (crop.lastKnownDay === undefined || crop.lastKnownDay >= date)
  );
}
