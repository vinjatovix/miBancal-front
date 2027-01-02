import {
  act,
  fireEvent,
  screen,
  waitFor,
  within
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import type { RouteObject } from 'react-router-dom';
import { vi } from 'vitest';

import LocationLayoutPage from '../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getBedForEdit } from '../../src/services/beds.service';
import { getLocationLayout } from '../../src/services/locations.service';
import { getPlantRelationsForPlants } from '../../src/services/plantRelations.service';
import type { LocationLayoutResponse } from '../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { buildBed } from '../fixtures/beds/buildBed';
import {
  buildInteractionGarden,
  GARDEN_IDS
} from '../fixtures/locations/buildInteractionGarden';
import { buildBatchPlantRelation } from '../fixtures/plantRelations/buildPlantRelation';
import { MODE_NAMES, type ModeName } from '../fixtures/layoutModeNames';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from './identityCanvasGeometry';
import { layoutCanvas, mousePointer } from './layoutCursorPreviewPage';
import { restorePointerCapture, stubPointerCapture } from './pointerCapture';
import { renderWithProviders } from './renderWithProviders';

export const TOOL_NAMES = {
  select: /^Seleccionar y mover en grupo/,
  brush: /^Brochas de siembra/
} as const;

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const ROUTE = '/locations/loc-1/layout';

type User = ReturnType<typeof userEvent.setup>;

interface CanvasPoint {
  readonly x: number;
  readonly y: number;
}

function stubReducedMotion(): void {
  const matchMedia = window.matchMedia;
  vi.stubGlobal('matchMedia', (query: string) => {
    const list = matchMedia(query);
    return query === REDUCED_MOTION_QUERY ? { ...list, matches: true } : list;
  });
}

export function stubLayoutPage(): void {
  vi.clearAllMocks();
  vi.mocked(getBedForEdit).mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  vi.mocked(getPlantRelationsForPlants).mockResolvedValue([]);
  stubPointerCapture();
  stubIdentityCanvasGeometry();
  stubReducedMotion();
}

export function restoreLayoutPage(): void {
  restorePointerCapture();
  restoreCanvasGeometry();
}

export async function goToMode(user: User, mode: ModeName): Promise<void> {
  await user.click(await screen.findByRole('radio', { name: mode }));
}

function flushQueryNotifications(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export async function openInteractionPage({
  layout = buildInteractionGarden(),
  mode = MODE_NAMES.plants,
  bedId = GARDEN_IDS.ground,
  exits,
  page = <LocationLayoutPage />
}: {
  readonly layout?: LocationLayoutResponse;
  readonly mode?: ModeName;
  readonly bedId?: string | null;
  readonly exits?: readonly RouteObject[];
  readonly page?: ReactElement;
} = {}) {
  let version = 1;
  const serve = (next: LocationLayoutResponse) =>
    vi.mocked(getLocationLayout).mockResolvedValue({
      layout: next,
      etag: `"${version++}"`
    });
  serve(layout);
  const { queryClient, router } = renderWithProviders(page, {
    path: '/locations/:id/layout',
    route: `${ROUTE}?${new URLSearchParams(bedId ? { bed: bedId } : {})}`,
    initialToken: VALID_TEST_TOKEN,
    exits
  });
  const user = userEvent.setup();
  await goToMode(user, mode);
  await waitFor(() => {
    if (queryClient.isFetching() > 0) throw new Error('The plan is loading');
  });
  const refresh = async (next: LocationLayoutResponse) => {
    serve(next);
    await act(async () => {
      await queryClient.invalidateQueries();
      await flushQueryNotifications();
    });
  };
  return { user, refresh, queryClient, router };
}

export function namedButton(name: string | RegExp): HTMLElement {
  return screen.getByRole('button', { name });
}

export function press(point: CanvasPoint, target = layoutCanvas()): void {
  fireEvent.pointerDown(
    target,
    mousePointer({ clientX: point.x, clientY: point.y, buttons: 1 })
  );
}

export function moveTo(point: CanvasPoint, target = layoutCanvas()): void {
  fireEvent.pointerMove(
    target,
    mousePointer({ clientX: point.x, clientY: point.y, buttons: 1 })
  );
}

export function release(point: CanvasPoint, target = layoutCanvas()): void {
  fireEvent.pointerUp(
    target,
    mousePointer({ clientX: point.x, clientY: point.y })
  );
}

export function tapAt(point: CanvasPoint, target = layoutCanvas()): void {
  press(point, target);
  release(point, target);
}

export async function chooseBrush(user: User): Promise<void> {
  await user.click(namedButton(TOOL_NAMES.brush));
}

async function openTabIfShown(user: User, name: RegExp): Promise<void> {
  const tab = screen.queryByRole('tab', { name });
  if (tab) await user.click(tab);
}

export const SELECTION_BAR = 'Acciones de selección';

export async function openSelectionSheet(user: User): Promise<HTMLElement> {
  await user.click(namedButton('Más'));
  return screen.getByRole('dialog', { name: SELECTION_BAR });
}

export const MORE_MENU = 'Más opciones del plano';

export async function openMoreMenu(user: User): Promise<void> {
  await user.click(namedButton(MORE_MENU));
}

export async function chooseInMoreMenu(
  user: User,
  name: string
): Promise<void> {
  await openMoreMenu(user);
  await user.click(screen.getByRole('menuitem', { name }));
}

async function openSheetIfOffered(user: User, name: RegExp): Promise<void> {
  const opener = screen.queryByRole('button', { name });
  if (opener?.getAttribute('aria-haspopup') === 'dialog') {
    await user.click(opener);
  }
}

export async function showUnplacedCrops(user: User): Promise<void> {
  await openSheetIfOffered(user, /^Sin sitio \d+$/);
  await openTabIfShown(user, /^Sin sitio/);
}

export async function showCatalog(user: User): Promise<void> {
  await openSheetIfOffered(user, /^Catálogo$/);
  await openTabIfShown(user, /^Catálogo$/);
  await user.click(namedButton('Mis favoritas'));
  await screen.findByRole('button', { name: 'Sembrar Albahaca' });
}

export const NEW_CROP_SHEET = 'Datos de la siembra';
export const PLACING_BAR = 'Colocar cultivos';

export async function startPlacing(user: User): Promise<void> {
  const sheet = screen.queryByRole('dialog', { name: NEW_CROP_SHEET });
  if (!sheet) return;
  await user.click(within(sheet).getByRole('button', { name: /^Colocar / }));
}

export async function finishPlacing(user: User): Promise<void> {
  const bar = screen.queryByRole('region', { name: PLACING_BAR });
  if (bar) await user.click(within(bar).getByRole('button'));
}

function dragEvent(type: string, { x, y }: CanvasPoint, plantId: string) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y
  });
  const dataTransfer = { getData: () => plantId, setData: vi.fn() };
  return Object.assign(event, { dataTransfer });
}

const CATALOG_CARD_POINT = { x: 0, y: 0 };

export function startCatalogDrag(plantName: string, plantId: string): void {
  fireEvent(
    namedButton(`Sembrar ${plantName}`),
    dragEvent('dragstart', CATALOG_CARD_POINT, plantId)
  );
}

export function endCatalogDrag(plantName: string): void {
  fireEvent.dragEnd(
    screen.getByRole('button', { name: `Sembrar ${plantName}`, hidden: true })
  );
}

export function dragPlantOver(point: CanvasPoint, plantId: string): void {
  fireEvent(layoutCanvas(), dragEvent('dragover', point, plantId));
}

export function dropPlantAt(point: CanvasPoint, plantId: string): void {
  fireEvent(layoutCanvas(), dragEvent('drop', point, plantId));
}

export function savePlantingButton(): HTMLElement {
  return screen.getByRole('button', { name: /^Guardar( cambios.*| \d+)?$/ });
}

export function isInactive(button: HTMLElement): boolean {
  return (
    button.matches(':disabled') ||
    button.getAttribute('aria-disabled') === 'true'
  );
}

export function placementPreviews(): NodeListOf<Element> {
  return layoutCanvas().querySelectorAll('.location-placement-layer__preview');
}

export function groundBed(): HTMLElement {
  return namedButton(/^Bancal Suelo,/);
}

export function pepperCrop(): HTMLElement {
  return namedButton(/^Pimiento/);
}

export async function restSowingTool(user: User): Promise<void> {
  const selectTool = screen.queryByRole('button', { name: TOOL_NAMES.select });
  if (selectTool) await user.click(selectTool);
}

export async function selectPepper(user: User): Promise<void> {
  await restSowingTool(user);
  await user.click(pepperCrop());
  await waitFor(() => {
    const isLoading = namedButton(/^Duplicar/).hasAttribute('aria-disabled');
    if (isLoading) throw new Error('The crop data is loading');
  });
}

export function associationLine(): HTMLElement {
  return namedButton(/^Asociación simbiótica/);
}

export function isTransparent(line: HTMLElement): boolean {
  return line.closest('g')?.getAttribute('pointer-events') === 'none';
}

export function serveAssociation(): void {
  vi.mocked(getPlantRelationsForPlants).mockResolvedValue([
    buildBatchPlantRelation({
      sourcePlantId: 'plant-1',
      targetPlantId: 'plant-3',
      proximity: { minDistanceCm: 0, maxDistanceCm: 150 }
    })
  ]);
}
