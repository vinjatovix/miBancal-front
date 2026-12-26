import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { RouteObject } from 'react-router-dom';
import { expect, vi } from 'vitest';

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

function updated(
  server: GardenServer,
  { version, seedLotId, variety, notes, ...rest }: BatchUpdatePlantInstanceItem
): PlantInstanceResponse {
  const saved = server.get(rest.id) ?? SAVED_TOMATO;
  const keep = (next: string | null | undefined, current?: string) =>
    next === undefined ? current : (next ?? undefined);
  const next = {
    ...saved,
    ...rest,
    seedLotId: keep(seedLotId, saved.seedLotId),
    variety: keep(variety, saved.variety),
    notes: keep(notes, saved.notes),
    version: version + 1
  };
  server.set(rest.id, next);
  return next;
}

function serveGarden(server: GardenServer): void {
  vi.mocked(getLocationLayout).mockImplementation(async () => ({
    layout: gardenOf(server),
    etag: '"garden"'
  }));
  vi.mocked(getAllPlantInstancesByBeds).mockImplementation(async () => ({
    data: [...server.values()]
  }));
  vi.mocked(batchUpdatePlantInstances).mockImplementation(
    async ({ items }) => ({ data: items.map((item) => updated(server, item)) })
  );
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
  await waitFor(() => expect(cardDay()).toBeEnabled());
  return cardDay();
}

export async function changeCardDay(day: string): Promise<void> {
  fireEvent.change(await loadedCardDay(), { target: { value: day } });
}

export async function applyDetails({ user }: GardenPage): Promise<void> {
  await user.click(
    within(detailsCard()).getByRole('button', { name: 'Aplicar' })
  );
}

export async function correctDay(page: GardenPage, day: string): Promise<void> {
  await changeCardDay(day);
  await applyDetails(page);
}

export async function saveChanges({ user }: GardenPage): Promise<void> {
  await user.click(savePlantingButton());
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

export const ANSWERS = {
  apply: 'Aplicar',
  discard: 'Descartar',
  close: 'Cerrar ventana'
} as const;

type Answer = (typeof ANSWERS)[keyof typeof ANSWERS];

export function queryQuestion(): HTMLElement | null {
  return screen.queryByRole('dialog', {
    name: '¿Aplicar los datos del cultivo?'
  });
}

export async function answerQuestion(
  { user }: Pick<GardenPage, 'user'>,
  answer: Answer
): Promise<void> {
  const question = await screen.findByRole('dialog', {
    name: '¿Aplicar los datos del cultivo?'
  });
  await user.click(within(question).getByRole('button', { name: answer }));
  expect(queryQuestion()).not.toBeInTheDocument();
}
