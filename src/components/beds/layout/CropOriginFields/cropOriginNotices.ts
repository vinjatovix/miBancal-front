import type { CropOrigin } from '../../../../shared/utils/cropOrigin';

export const ORIGIN_NOTICE_KINDS = {
  logsSowing: 'logsSowing',
  leavesLog: 'leavesLog',
  logsPlanting: 'logsPlanting',
  leavesPlantingLog: 'leavesPlantingLog',
  waitsPlanting: 'waitsPlanting',
  removesLot: 'removesLot'
} as const;

export type OriginNoticeKind =
  (typeof ORIGIN_NOTICE_KINDS)[keyof typeof ORIGIN_NOTICE_KINDS];

export interface CropOriginNotice {
  readonly kind: OriginNoticeKind;
  readonly text: string;
}

export type CropOriginNotices = Partial<
  Record<CropOrigin, readonly CropOriginNotice[]>
>;
