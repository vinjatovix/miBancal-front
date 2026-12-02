import { useCallback, useState } from 'react';

export function useCropSelection() {
  const [selectedCropId, setSelectedCropId] = useState<string | null>(null);
  const [selectedCropIds, setSelectedCropIds] = useState<ReadonlySet<string>>(
    new Set()
  );

  const selectCrop = useCallback((id: string | null) => {
    setSelectedCropId(id);
    setSelectedCropIds(id ? new Set([id]) : new Set());
  }, []);

  const replaceSelection = useCallback((ids: ReadonlySet<string>) => {
    setSelectedCropIds(ids);
    if (ids.size === 1) {
      setSelectedCropId(Array.from(ids)[0]);
    } else if (ids.size === 0) {
      setSelectedCropId(null);
    }
  }, []);

  const toggleCropSelection = useCallback((id: string) => {
    setSelectedCropIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      setSelectedCropId(next.size === 1 ? Array.from(next)[0] : null);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedCropIds(new Set());
    setSelectedCropId(null);
  }, []);

  const pruneSelection = useCallback((removedIds: ReadonlySet<string>) => {
    setSelectedCropIds(
      (current) => new Set([...current].filter((id) => !removedIds.has(id)))
    );
    setSelectedCropId((current) =>
      current && removedIds.has(current) ? null : current
    );
  }, []);

  return {
    selectedCropId,
    selectedCropIds,
    selectCrop,
    setSelectedCropIds: replaceSelection,
    toggleCropSelection,
    clearSelection,
    pruneSelection
  };
}
