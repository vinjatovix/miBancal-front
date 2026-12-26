import { useQueries, type UseQueryResult } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  CROP_DETAILS_STATUSES,
  type CropDetails,
  type CropDetailsStatus
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { PlantInstanceListResult } from '../../../../../services/plantInstances.service';
import { plantInstanceKeys } from '../../../../../shared/reactQuery/plantInstanceKeys';
import { LOCATION_QUERY_DEFAULTS } from '../../../../../shared/reactQuery/queryDefaults';
import { sortedUniqueIds } from '../../../../../shared/utils/sortedUniqueIds';
import type { UnplacedCrop } from '../../../../../types/PlantInstance/plantPlacementTypes';
import type {
  CropCorrections,
  CropDetailsById
} from '../layoutPlantingDraftCorrections';
import { loadBedCrops } from './cropDetailsLoader';
import { serverCropDetails } from './cropDetailsOf';

interface UseSelectedCropDetailsParams {
  readonly userId: string;
  readonly serverById: ReadonlyMap<string, UnplacedCrop>;
  readonly selectedCropIds: ReadonlySet<string>;
  readonly corrections: CropCorrections;
}

interface BedCropsRead {
  readonly bedId: string;
  readonly data: PlantInstanceListResult | undefined;
  readonly isFetching: boolean;
  readonly error: unknown;
  readonly refetch: () => Promise<unknown>;
}

interface OutdatedBed {
  readonly read: BedCropsRead;
  readonly attempt: string;
  readonly hasSelectedCrops: boolean;
}

function savedCropsOf(
  ids: Iterable<string>,
  serverById: ReadonlyMap<string, UnplacedCrop>
): readonly UnplacedCrop[] {
  return [...ids].flatMap((id) => serverById.get(id) ?? []);
}

function indexDetails(reads: readonly BedCropsRead[]): CropDetailsById {
  return new Map<string, CropDetails>(
    reads.flatMap(({ data }) =>
      (data?.data ?? []).map((instance) => [
        instance.id,
        serverCropDetails(instance)
      ])
    )
  );
}

function findOutdatedBeds(
  crops: readonly UnplacedCrop[],
  reads: readonly BedCropsRead[],
  detailsById: CropDetailsById,
  selectedCropIds: ReadonlySet<string>
): readonly OutdatedBed[] {
  return reads.flatMap((read) => {
    const outdated = crops.filter(
      ({ id, bedId, version }) =>
        bedId === read.bedId && (detailsById.get(id)?.version ?? -1) < version
    );
    if (outdated.length === 0) return [];
    const wanted = outdated.map(({ id, version }) => `${id}:${version}`);
    return [
      {
        read,
        attempt: [read.bedId, ...wanted].join(),
        hasSelectedCrops: outdated.some(({ id }) => selectedCropIds.has(id))
      }
    ];
  });
}

function needsRepetition({ isFetching, data, error }: BedCropsRead): boolean {
  return !isFetching && data !== undefined && error === null;
}

function statusOf(
  outdatedBeds: readonly OutdatedBed[],
  failed: OutdatedBed | undefined
): CropDetailsStatus {
  if (failed) return CROP_DETAILS_STATUSES.error;
  return outdatedBeds.length > 0
    ? CROP_DETAILS_STATUSES.loading
    : CROP_DETAILS_STATUSES.ready;
}

export function useSelectedCropDetails({
  userId,
  serverById,
  selectedCropIds,
  corrections
}: UseSelectedCropDetailsParams) {
  const needed = useMemo(
    () =>
      savedCropsOf(
        new Set([...selectedCropIds, ...corrections.keys()]),
        serverById
      ),
    [selectedCropIds, corrections, serverById]
  );
  const bedIds = useMemo(
    () => sortedUniqueIds(needed.map((crop) => crop.bedId)),
    [needed]
  );

  const combine = useCallback(
    (
      results: UseQueryResult<PlantInstanceListResult>[]
    ): readonly BedCropsRead[] =>
      results.map(({ data, isFetching, error, refetch }, index) => ({
        bedId: bedIds[index],
        data,
        isFetching,
        error,
        refetch
      })),
    [bedIds]
  );
  const reads = useQueries({
    queries: bedIds.map((bedId) => ({
      queryKey: plantInstanceKeys.byBeds(userId, [bedId]),
      queryFn: () => loadBedCrops(bedId),
      enabled: Boolean(userId),
      ...LOCATION_QUERY_DEFAULTS
    })),
    combine
  });

  const detailsById = useMemo(() => indexDetails(reads), [reads]);
  const outdatedBeds = useMemo(
    () => findOutdatedBeds(needed, reads, detailsById, selectedCropIds),
    [needed, reads, detailsById, selectedCropIds]
  );

  const requested = useRef(new Set<string>());
  const [repeated, setRepeated] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    for (const { read, attempt } of outdatedBeds) {
      if (!needsRepetition(read) || requested.current.has(attempt)) continue;
      requested.current.add(attempt);
      void read
        .refetch()
        .then(() => setRepeated((prev) => new Set(prev).add(attempt)));
    }
  }, [outdatedBeds]);

  const awaited = outdatedBeds.filter((bed) => bed.hasSelectedCrops);
  const failed = awaited.find(
    ({ read, attempt }) =>
      !read.isFetching && (read.error !== null || repeated.has(attempt))
  );

  const retry = useCallback(() => {
    for (const { read } of outdatedBeds) void read.refetch();
  }, [outdatedBeds]);

  const status = statusOf(awaited, failed);
  const error = failed?.read.error ?? null;
  return useMemo(
    () => ({ detailsById, status, error, retry }),
    [detailsById, status, error, retry]
  );
}
