export const CROP_DETAILS_STATUSES = {
  loading: 'loading',
  error: 'error',
  ready: 'ready'
} as const;

export type CropDetailsStatus =
  (typeof CROP_DETAILS_STATUSES)[keyof typeof CROP_DETAILS_STATUSES];

export interface CropDetails {
  readonly sownAt: string;
  readonly firstTransplantAt: string | null;
  readonly lastTransplantAt: string | null;
  readonly plantedAt: string | null;
  readonly germinatedAt: string | null;
  readonly version: number;
}
