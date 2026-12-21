import { useCallback, useState } from 'react';

interface SeedMarks {
  readonly selection: ReadonlySet<string>;
  readonly ids: ReadonlySet<string>;
}

const NO_MARKS: ReadonlySet<string> = new Set();

export function useTransplantSeedMarks(selectedCropIds: ReadonlySet<string>) {
  const [marks, setMarks] = useState<SeedMarks>({
    selection: selectedCropIds,
    ids: NO_MARKS
  });
  const markedSeedIds =
    marks.selection === selectedCropIds ? marks.ids : NO_MARKS;

  const toggleSeed = useCallback(
    (seedId: string) => {
      const next = new Set(markedSeedIds);
      if (next.has(seedId)) next.delete(seedId);
      else next.add(seedId);
      setMarks({ selection: selectedCropIds, ids: next });
    },
    [markedSeedIds, selectedCropIds]
  );

  return { markedSeedIds, toggleSeed };
}
