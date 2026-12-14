import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface UseSeedLotFiltersReturn {
  readonly page: number;
  readonly plantId?: string;
  readonly setPlantId: (plantId: string | undefined) => void;
  readonly setPage: (page: number) => void;
}

function parsePage(value: string | null): number {
  if (!value) return 1;
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function parsePlantId(value: string | null): string | undefined {
  if (!value) return undefined;
  return UUID_REGEX.test(value) ? value : undefined;
}

export function useSeedLotFilters(): UseSeedLotFiltersReturn {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = useMemo(
    () => parsePage(searchParams.get('page')),
    [searchParams]
  );
  const plantId = useMemo(
    () => parsePlantId(searchParams.get('plantId')),
    [searchParams]
  );

  const setPlantId = useCallback(
    (newPlantId: string | undefined) => {
      const next = new URLSearchParams(searchParams);
      next.delete('page');
      if (newPlantId && UUID_REGEX.test(newPlantId)) {
        next.set('plantId', newPlantId);
      } else {
        next.delete('plantId');
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const setPage = useCallback(
    (newPage: number) => {
      const next = new URLSearchParams(searchParams);
      if (newPage > 1) {
        next.set('page', String(newPage));
      } else {
        next.delete('page');
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  return { page, plantId, setPlantId, setPage };
}
