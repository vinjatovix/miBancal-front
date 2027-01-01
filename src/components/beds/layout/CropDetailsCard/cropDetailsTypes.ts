import type { ReactNode } from 'react';

import type {
  BoughtSeedling,
  CropArrival
} from '../../../../types/PlantInstance/PlantInstance';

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
  readonly sownHere: boolean;
  readonly boughtSeedling: BoughtSeedling | null;
  readonly germinatedAt: string | null;
  readonly arrival: CropArrival | null;
  readonly version: number;
  readonly seedLotId: string | null;
  readonly variety: string | null;
  readonly notes: string | null;
  readonly holeId: string | null;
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

export type UndoFor = (control: CropFieldControl) => ReactNode;

export interface CropFlagControl {
  readonly isChecked: boolean;
  readonly isMixed: boolean;
  readonly onChange: (isChecked: boolean) => void;
}

export interface CropEraseAllControl {
  readonly isPending: boolean;
  readonly onToggle: () => void;
}

export interface CropTextControl extends CropFieldControl {
  readonly eraseAll?: CropEraseAllControl;
}
