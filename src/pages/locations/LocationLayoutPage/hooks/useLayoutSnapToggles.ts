import { useCallback, useState } from 'react';

export interface LayoutSnapToggles {
  readonly gridSnapEnabled: boolean;
  readonly neighborSnapEnabled: boolean;
  readonly toggleGridSnap: () => void;
  readonly toggleNeighborSnap: () => void;
}

export function useLayoutSnapToggles(): LayoutSnapToggles {
  const [gridSnapEnabled, setGridSnapEnabled] = useState(true);
  const [neighborSnapEnabled, setNeighborSnapEnabled] = useState(true);
  const toggleGridSnap = useCallback(
    () => setGridSnapEnabled((prev) => !prev),
    []
  );
  const toggleNeighborSnap = useCallback(
    () => setNeighborSnapEnabled((prev) => !prev),
    []
  );
  return {
    gridSnapEnabled,
    neighborSnapEnabled,
    toggleGridSnap,
    toggleNeighborSnap
  };
}
