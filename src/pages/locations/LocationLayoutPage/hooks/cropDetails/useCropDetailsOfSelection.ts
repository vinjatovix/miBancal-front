import { useMemo } from 'react';

import {
  selectedCropDetails,
  type SelectedCropDetails
} from './selectedCropDetails';

type Sources = Parameters<typeof selectedCropDetails>[0];

export function useCropDetailsOfSelection({
  cropsByBed,
  selection,
  created,
  corrections,
  loaded
}: Sources): SelectedCropDetails {
  return useMemo(
    () =>
      selectedCropDetails({
        cropsByBed,
        selection,
        created,
        corrections,
        loaded
      }),
    [cropsByBed, selection, created, corrections, loaded]
  );
}
