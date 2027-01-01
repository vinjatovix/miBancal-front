import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import LocationLayoutPage from '../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../src/services/locations.service';
import type { PlacedBedSummary } from '../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { buildLocationLayout } from '../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../fixtures/layoutModeNames';
import { renderWithProviders } from './renderWithProviders';

type User = ReturnType<typeof userEvent.setup>;
type PointerOverrides = Readonly<Record<string, number | string>>;

export async function openLayoutPlanting(
  placedBeds: readonly PlacedBedSummary[]
): Promise<User> {
  vi.mocked(getLocationLayout).mockResolvedValue({
    layout: buildLocationLayout({ placedBeds, unplacedBeds: [] }),
    etag: '"1"'
  });
  renderWithProviders(<LocationLayoutPage />, {
    path: '/locations/:id/layout',
    route: '/locations/loc-1/layout',
    initialToken: VALID_TEST_TOKEN
  });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.plants })
  );
  return user;
}

export async function chooseCatalogPlant(
  user: User,
  plantName: string
): Promise<void> {
  await user.type(
    await screen.findByPlaceholderText('Busca por nombre o especie'),
    plantName
  );
  await user.click(
    await screen.findByRole('button', { name: `Sembrar ${plantName}` })
  );
}

export function layoutCanvas(): Element {
  return screen.getByRole('graphics-document', { name: /Plano a escala/ });
}

export function mousePointer(overrides: PointerOverrides = {}) {
  return {
    pointerId: 1,
    pointerType: 'mouse',
    buttons: 0,
    clientX: 60,
    clientY: 60,
    ...overrides
  };
}

export function hoverCanvas(
  overrides: PointerOverrides = {},
  target: Element = layoutCanvas()
): void {
  fireEvent.pointerMove(target, mousePointer(overrides));
}

export function tapCanvas(
  overrides: PointerOverrides = {},
  target: Element = layoutCanvas()
): void {
  fireEvent.pointerDown(target, mousePointer(overrides));
  fireEvent.pointerUp(target, mousePointer(overrides));
}

export function cursorLayer(): Element | null {
  return layoutCanvas().querySelector('.location-cursor-preview-layer');
}

export function cursorMarks(): readonly Element[] {
  return [
    ...(cursorLayer()?.querySelectorAll('.location-placement-layer__preview') ??
      [])
  ];
}

export function isCollidingMark(mark: Element): boolean {
  return mark.classList.contains(
    'location-placement-layer__preview--collision'
  );
}
