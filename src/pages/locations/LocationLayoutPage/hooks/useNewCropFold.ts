import { useCallback } from 'react';

import { usePlantScopedState } from './usePlantScopedState';

export interface NewCropFoldState {
  readonly isOpen: boolean;
  readonly toggle: () => void;
  readonly reset: () => void;
}

export function useNewCropFold(plantId: string | undefined): NewCropFoldState {
  const [isOpen, setIsOpen, reset] = usePlantScopedState<boolean>(
    false,
    plantId
  );
  const toggle = useCallback(
    () => setIsOpen((current) => !current),
    [setIsOpen]
  );
  return { isOpen, toggle, reset };
}
