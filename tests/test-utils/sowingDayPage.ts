import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';

import { batchPlacePlantInstances } from '../../src/services/plantInstances.service';
import {
  buildGroundBed,
  buildInteractionGarden,
  buildSeedbed,
  GARDEN_IDS
} from '../fixtures/locations/buildInteractionGarden';
import {
  openInteractionPage,
  savePlantingButton,
  showCatalog
} from './layoutInteractionPage';

export const SOWING_DAYS = {
  today: '2026-12-25',
  yesterday: '2026-12-24',
  threeWeeksAgo: '2026-12-04',
  nextYear: '2027-01-04'
} as const;

export const DAY_LABEL = 'Día de siembra';
export const DAY_REQUIRED = 'Elige el día de siembra';
export const SEEDS_LABEL = 'Semillas por golpe';

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

export function freezeToday(): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 25, 9, 30));
}

export async function openEmptyGarden(
  bedId: string | null = GARDEN_IDS.ground
): Promise<User> {
  const { user } = await openInteractionPage({
    layout: buildInteractionGarden({
      placedBeds: [buildGroundBed([]), buildSeedbed([])]
    }),
    bedId
  });
  await showCatalog(user);
  return user;
}

export function dayField(): HTMLElement {
  return screen.getByLabelText(DAY_LABEL);
}

export function setDay(value: string): void {
  fireEvent.change(dayField(), { target: { value } });
}

export async function savedSowingDays(user: User): Promise<readonly string[]> {
  await user.click(savePlantingButton());
  await waitFor(() => expect(batchPlacePlantInstances).toHaveBeenCalled());
  await screen.findByText('Cambios guardados.');
  return vi
    .mocked(batchPlacePlantInstances)
    .mock.calls.flatMap(([request]) =>
      request.items.map((item) => item.sownAt)
    );
}
