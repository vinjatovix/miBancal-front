import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';

import type { CropCorrections } from './layoutPlantingDraftCorrections';

export interface CropCorrectionState {
  readonly corrections: CropCorrections;
  readonly setCorrections: Dispatch<SetStateAction<CropCorrections>>;
}

export function useCropCorrectionState(
  shared?: CropCorrectionState
): CropCorrectionState {
  const [corrections, setCorrections] = useState<CropCorrections>(new Map());
  const local = useMemo(() => ({ corrections, setCorrections }), [corrections]);
  return shared ?? local;
}
