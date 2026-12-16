import { useCallback, useMemo, useState } from 'react';

export interface LayoutSelection {
  readonly selectedId: string | null;
  readonly selectedGreenhouseId: string | null;
  readonly setSelectedId: (id: string | null) => void;
  readonly selectGreenhouse: (id: string | null) => void;
}

interface SelectionState {
  readonly bedId: string | null;
  readonly greenhouseId: string | null;
}

const NOTHING: SelectionState = { bedId: null, greenhouseId: null };

export function useLayoutSelection(): LayoutSelection {
  const [selection, setSelection] = useState<SelectionState>(NOTHING);

  const setSelectedId = useCallback((bedId: string | null) => {
    setSelection(bedId ? { bedId, greenhouseId: null } : NOTHING);
  }, []);

  const selectGreenhouse = useCallback((greenhouseId: string | null) => {
    setSelection(greenhouseId ? { bedId: null, greenhouseId } : NOTHING);
  }, []);

  return useMemo(
    () => ({
      selectedId: selection.bedId,
      selectedGreenhouseId: selection.greenhouseId,
      setSelectedId,
      selectGreenhouse
    }),
    [selection, setSelectedId, selectGreenhouse]
  );
}
