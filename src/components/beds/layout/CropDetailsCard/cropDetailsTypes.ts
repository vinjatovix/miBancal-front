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
  readonly seedLotId: string | null;
  readonly variety: string | null;
  readonly notes: string | null;
}

export interface CropFieldError {
  readonly message: string;
  readonly takesFocus: boolean;
}

export interface CropFieldControl {
  readonly value: string;
  readonly isMixed: boolean;
  readonly error: CropFieldError | undefined;
  readonly onChange: (value: string) => void;
}

export interface CropEraseAllControl {
  readonly isPending: boolean;
  readonly onToggle: () => void;
}

export interface CropTextControl extends CropFieldControl {
  readonly eraseAll?: CropEraseAllControl;
}
