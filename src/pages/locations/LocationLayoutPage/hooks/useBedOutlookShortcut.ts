import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useBedOutlookShortcut(bedId: string | null): () => void {
  const [, setSearchParams] = useSearchParams();

  return useCallback(() => {
    if (!bedId) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', 'plagas');
      next.set('scope', 'crops');
      next.set('bed', bedId);
      return next;
    });
  }, [setSearchParams, bedId]);
}
