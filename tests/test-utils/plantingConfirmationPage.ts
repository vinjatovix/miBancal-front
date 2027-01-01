import { screen } from '@testing-library/react';
import { vi } from 'vitest';

import { getEveryCultivationLogPage } from '../../src/services/cultivationLog.service';
import { buildSeedlingPlantingEntry } from '../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../fixtures/cultivationLog/buildCultivationLogPage';
import type { GardenPage } from './cropDetailsPage';

export const CONFIRM_PLANTING = 'Ya lo he plantado';
export const PLANTING_BLOCKED_BY_CHANGES =
  'Guarda o descarta los cambios antes de confirmarlo';

export function confirmPlantingButton(): Promise<HTMLElement> {
  return screen.findByRole('button', { name: CONFIRM_PLANTING });
}

export function queryConfirmPlantingButton(): HTMLElement | null {
  return screen.queryByRole('button', { name: CONFIRM_PLANTING });
}

export function serveSeedlingLog(
  { server }: Pick<GardenPage, 'server'>,
  notedIds: readonly string[] = []
): void {
  const openedVersions = new Map(
    [...server.values()].map(({ id, version }) => [id, version])
  );
  vi.mocked(getEveryCultivationLogPage).mockImplementation(async () => {
    const plantInstanceIds = [...server.values()]
      .filter(
        ({ id, version, boughtSeedling }) =>
          notedIds.includes(id) ||
          (boughtSeedling && version !== openedVersions.get(id))
      )
      .map(({ id }) => id);
    return [
      buildCultivationLogPage(
        plantInstanceIds.length > 0
          ? [buildSeedlingPlantingEntry({ plantInstanceIds })]
          : []
      )
    ];
  });
}
