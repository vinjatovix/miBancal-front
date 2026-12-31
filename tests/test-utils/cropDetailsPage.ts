import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { RouteObject } from 'react-router-dom';
import { vi } from 'vitest';

import { getLocationLayout } from '../../src/services/locations.service';
import {
  batchRemovePlantInstances,
  batchUpdatePlantInstances,
  getAllPlantInstancesByBeds
} from '../../src/services/plantInstances.service';
import { cropEnteredAt } from '../../src/shared/utils/cropEnteredAt';
import type {
  BatchUpdatePlantInstanceItem,
  PlantInstanceResponse
} from '../../src/types/PlantInstance/PlantInstance';
import type { LayoutCrop } from '../../src/types/Location/LocationLayout';
import {
  buildGroundBed,
  buildInteractionGarden,
  buildSeedbed,
  GARDEN_IDS,
  HOLE_SEEDS
} from '../fixtures/locations/buildInteractionGarden';
import { omitKeys } from '../fixtures/omitKeys';
import { buildPlantInstance } from '../fixtures/plantInstances/buildPlantInstance';
import {
  namedButton,
  openInteractionPage,
  savePlantingButton,
  TOOL_NAMES
} from './layoutInteractionPage';
import { expectEditable } from './cropFieldLocks';
import { patchedCrop } from './patchedCrop';
import { SOWING_DAYS } from './sowingDayPage';

export const CARD_NAME = 'Datos del cultivo';
export const TOMATO_NAME = 'Tomate Corazón de Buey';
export const SAVED_NOTICE = 'Cambios guardados.';

const FINE_POINTER = '(pointer: fine)';
const LANDSCAPE = '(orientation: landscape)';

export const SAVED_TOMATO = buildPlantInstance({
  id: GARDEN_IDS.tomato,
  bedId: GARDEN_IDS.ground,
  plantId: 'plant-1',
  position: { x: 50, y: 150 },
  sownAt: SOWING_DAYS.yesterday
});

export const SAVED_PEPPER = buildPlantInstance({
  id: GARDEN_IDS.pepper,
  bedId: GARDEN_IDS.ground,
  plantId: 'plant-3',
  position: { x: 50, y: 50 },
  sownAt: SOWING_DAYS.yesterday
});

export const SAVED_BASIL: PlantInstanceResponse = omitKeys(
  buildPlantInstance({
    id: GARDEN_IDS.basil,
    bedId: GARDEN_IDS.ground,
    plantId: 'plant-2',
    sownAt: SOWING_DAYS.yesterday
  }),
  ['position']
);

export const SAVED_CROPS = [SAVED_TOMATO, SAVED_PEPPER, SAVED_BASIL];

export const SAVED_SEEDS: readonly PlantInstanceResponse[] = HOLE_SEEDS.map(
  ({ id, position }) =>
    buildPlantInstance({
      id,
      position,
      bedId: GARDEN_IDS.seedbed,
      plantId: 'plant-2',
      holeId: GARDEN_IDS.hole,
      sownAt: SOWING_DAYS.yesterday
    })
);

export type GardenServer = Map<string, PlantInstanceResponse>;

function toLayoutCrop(instance: PlantInstanceResponse): LayoutCrop {
  const { id, plantId, position, growthStatus, version } = instance;
  const { holeId, seedLotId } = instance;
  return {
    id,
    plantId,
    growthStatus,
    version,
    enteredAt: cropEnteredAt(instance),
    ...(position && { position }),
    ...(holeId && { holeId }),
    ...(seedLotId && { seedLotId })
  };
}

function cropsIn(server: GardenServer, bed: string): readonly LayoutCrop[] {
  return [...server.values()]
    .filter(({ bedId }) => bedId === bed)
    .map(toLayoutCrop);
}

function gardenOf(server: GardenServer) {
  const seeds = cropsIn(server, GARDEN_IDS.seedbed);
  return buildInteractionGarden({
    placedBeds: [
      buildGroundBed(cropsIn(server, GARDEN_IDS.ground)),
      ...(seeds.length > 0 ? [buildSeedbed(seeds)] : [])
    ]
  });
}

function serveGarden(server: GardenServer): void {
  vi.mocked(getLocationLayout).mockImplementation(async () => ({
    layout: gardenOf(server),
    etag: '"garden"'
  }));
  vi.mocked(getAllPlantInstancesByBeds).mockImplementation(async () => ({
    data: [...server.values()]
  }));
  vi.mocked(batchUpdatePlantInstances).mockImplementation(async ({ items }) => {
    const data = items.map((item) =>
      patchedCrop(server.get(item.id) ?? SAVED_TOMATO, item)
    );
    for (const crop of data) server.set(crop.id, crop);
    return { data };
  });
  vi.mocked(batchRemovePlantInstances).mockImplementation(async ({ items }) => {
    for (const { id } of items) server.delete(id);
  });
}

export async function openGardenWithCrops(
  crops: readonly PlantInstanceResponse[] = SAVED_CROPS,
  {
    exits,
    bedId
  }: {
    readonly exits?: readonly RouteObject[];
    readonly bedId?: string;
  } = {}
) {
  const server: GardenServer = new Map(crops.map((crop) => [crop.id, crop]));
  const page = await openInteractionPage({
    layout: gardenOf(server),
    exits,
    bedId
  });
  serveGarden(server);
  return { ...page, server };
}

export type GardenPage = Awaited<ReturnType<typeof openGardenWithCrops>>;

export async function chooseSelectTool({ user }: GardenPage): Promise<void> {
  await user.click(namedButton(TOOL_NAMES.select));
}

export function cropNode(name: string): HTMLElement {
  return namedButton(new RegExp(`^${name}(,| en)`));
}

export function clickCrops(...names: readonly string[]): void {
  names.forEach((name, index) => {
    fireEvent.click(cropNode(name), { shiftKey: index > 0 });
  });
}

export async function selectCrops(
  page: GardenPage,
  ...names: readonly string[]
): Promise<void> {
  await chooseSelectTool(page);
  clickCrops(...names);
}

export function detailsCard(): HTMLElement {
  return screen.getByRole('region', { name: CARD_NAME });
}

export function queryDetailsCard(): HTMLElement | null {
  return screen.queryByRole('region', { name: CARD_NAME });
}

export function cardDay(): HTMLElement {
  return within(detailsCard()).getByLabelText('Día de siembra');
}

export async function loadedCardDay(): Promise<HTMLElement> {
  await waitFor(() => expectEditable(cardDay()));
  return cardDay();
}

export async function changeCardDay(day: string): Promise<void> {
  fireEvent.change(await loadedCardDay(), { target: { value: day } });
}

function selectedCropNodes(): readonly HTMLElement[] {
  return screen
    .getAllByRole('button', { pressed: true })
    .filter((node) => node.matches('.location-placement-layer__node'));
}

async function reopenSheet(
  { user }: GardenPage,
  closeButton: HTMLElement
): Promise<void> {
  await user.click(closeButton);
  if (queryDetailsCard()) return;
  await user.click(namedButton(/^\d+ cultivos?/));
}

export async function applyDetails(page: GardenPage): Promise<void> {
  const closeButton = screen.queryByRole('button', { name: 'Cerrar ventana' });
  if (closeButton) {
    await reopenSheet(page, closeButton);
    return;
  }
  const crops = selectedCropNodes();
  await page.user.click(namedButton(/^Limpiar/));
  if (queryDetailsCard()) return;
  crops.forEach((crop, index) =>
    fireEvent.click(crop, { shiftKey: index > 0 })
  );
  await loadedCardDay();
}

export async function correctDay(page: GardenPage, day: string): Promise<void> {
  await changeCardDay(day);
  await applyDetails(page);
}

export async function saveChanges({ user }: GardenPage): Promise<void> {
  await user.click(savePlantingButton());
}

export async function discardChanges({ user }: GardenPage): Promise<void> {
  await user.click(namedButton('Descartar cambios'));
  await user.click(
    within(screen.getByRole('alertdialog')).getByRole('button', {
      name: /^Descartar/
    })
  );
}

export async function saveSuccessfully(page: GardenPage): Promise<void> {
  await saveChanges(page);
  await screen.findByText(SAVED_NOTICE);
}

export function sentUpdates(): readonly BatchUpdatePlantInstanceItem[] {
  return vi
    .mocked(batchUpdatePlantInstances)
    .mock.calls.flatMap(([request]) => request.items);
}

export function stubTouchScreen({ landscape = false } = {}): void {
  const matchMedia = window.matchMedia;
  vi.stubGlobal('matchMedia', (query: string) => {
    const list = matchMedia(query);
    if (query === FINE_POINTER) return { ...list, matches: false };
    return query === LANDSCAPE ? { ...list, matches: landscape } : list;
  });
}
