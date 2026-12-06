import { QueryClient } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AssociationCropPoint } from '../../../../src/components/beds/associations/types/cropAssociationTypes';
import { buildBotanicalRelationIndex } from '../../../../src/components/beds/associations/utils/botanicalRelationIndex';
import {
  computeActiveAssociationLinks,
  transformLocalToGlobal
} from '../../../../src/components/beds/associations/utils/cropAssociationGeometry';
import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  invalidatePlantQueries,
  invalidatePlantRelationQueries
} from '../../../../src/shared/reactQuery/catalogMutationKeys';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  BUDGET_LOCATION_ID,
  budgetPlantId,
  buildLayoutBudgetScenario,
  SECOND_BUDGET_LOCATION_ID,
  type BudgetLocation,
  type LayoutBudgetScenario
} from '../../../fixtures/locations/buildLayoutBudgetScenario';
import { flushBatchedReads } from '../../../test-utils/flushBatchedReads';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import {
  requestUrls,
  stubFetchByRequest,
  type FetchMock
} from '../../../test-utils/stubFetch';

const PATH = '/locations/:id/layout';
const MAX_IDS_PER_REQUEST = 100;

const LAYOUT_PATH = /^\/api\/v1\/locations\/[^/]+\/layout$/;

const READ_PATHS = {
  plantInstances: '/api/v1/plant-instances',
  plants: '/api/v1/plants',
  plantRelations: '/api/v1/plant-relations'
} as const;

const ID_FILTERS = {
  plantInstances: 'filter[bedId][in]',
  plants: 'filter[id][in]',
  plantRelations: 'filter[appliesToPlantId][in]'
} as const;

type ReadKind = keyof typeof READ_PATHS;

function pathOf(url: string): string {
  return new URL(url, 'http://test.local').pathname;
}

function readUrls(fetchMock: FetchMock, kind: ReadKind): string[] {
  return fetchMock.mock.calls
    .filter(
      ([url, init]) =>
        (init?.method ?? 'GET') === 'GET' && pathOf(url) === READ_PATHS[kind]
    )
    .map(([url]) => decodeURIComponent(url));
}

function layoutReads(fetchMock: FetchMock): number {
  return fetchMock.mock.calls.filter(
    ([url, init]) =>
      (init?.method ?? 'GET') === 'GET' && LAYOUT_PATH.test(pathOf(url))
  ).length;
}

function readCounts(fetchMock: FetchMock): Record<ReadKind | 'layout', number> {
  return {
    layout: layoutReads(fetchMock),
    plantInstances: readUrls(fetchMock, 'plantInstances').length,
    plants: readUrls(fetchMock, 'plants').length,
    plantRelations: readUrls(fetchMock, 'plantRelations').length
  };
}

function idsOf(url: string, kind: ReadKind): string[] {
  const query = new URLSearchParams(url.split('?')[1] ?? '');
  return (query.get(ID_FILTERS[kind]) ?? '').split(',').filter(Boolean);
}

function lastReadIds(fetchMock: FetchMock, kind: ReadKind): string[] {
  return idsOf(readUrls(fetchMock, kind).at(-1) ?? '', kind);
}

const POINTER_CAPTURE_METHODS = [
  'setPointerCapture',
  'hasPointerCapture',
  'releasePointerCapture'
] as const;

function stubPointerCapture(): void {
  for (const method of POINTER_CAPTURE_METHODS) {
    Object.defineProperty(Element.prototype, method, {
      configurable: true,
      value: vi.fn(() => false)
    });
  }
}

function restorePointerCapture(): void {
  for (const method of POINTER_CAPTURE_METHODS) {
    Reflect.deleteProperty(Element.prototype, method);
  }
}

function persistentQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } }
  });
}

function renderLayout(locationId: string, queryClient: QueryClient) {
  return renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: `/locations/${locationId}/layout`,
    initialToken: VALID_TEST_TOKEN,
    queryClient
  });
}

async function waitForLinesOf(location: BudgetLocation): Promise<void> {
  await screen.findByRole('graphics-document', { name: /Plano a escala/ });
  await waitFor(() =>
    expect(
      document.querySelectorAll('.crop-association-line__visual').length
    ).toBeGreaterThan(0)
  );
  await waitFor(() =>
    expect(
      screen.getAllByRole('button', { name: /^Planta \d+ en/ })
    ).toHaveLength(location.crops.length)
  );
}

function expectedLineKeys(
  scenario: LayoutBudgetScenario,
  location: BudgetLocation
): string[] {
  const beds = new Map(location.layout.placedBeds.map((bed) => [bed.id, bed]));
  const points: AssociationCropPoint[] = location.crops.map((crop) => {
    const bed = beds.get(crop.bedId);
    const plant = scenario.plants.get(crop.plantId);
    const family = plant?.identity.family;
    const global = transformLocalToGlobal(
      crop.position?.x ?? 0,
      crop.position?.y ?? 0,
      bed?.position?.x ?? 0,
      bed?.position?.y ?? 0,
      bed?.rotation ?? 0
    );
    return {
      id: crop.id,
      plantId: crop.plantId,
      bedId: crop.bedId,
      commonName: plant?.identity.name.primary ?? crop.plantId,
      genus: plant?.identity.genus,
      familyId: typeof family === 'string' ? family : family?.id,
      x: global.x,
      y: global.y,
      vitalRadius: 15
    };
  });
  const relationIndex = buildBotanicalRelationIndex(scenario.relations, points);
  return computeActiveAssociationLinks({ crops: points, relationIndex })
    .map((link) => lineKey(link.cropA, link.cropB, link.visualPolarity))
    .toSorted();
}

function lineKey(
  pointA: { readonly x: number; readonly y: number },
  pointB: { readonly x: number; readonly y: number },
  polarity: string
): string {
  const ends = [
    `${pointA.x},${pointA.y}`,
    `${pointB.x},${pointB.y}`
  ].toSorted();
  return `${ends.join('|')}:${polarity}`;
}

function renderedLineKeys(): string[] {
  return [...document.querySelectorAll('.crop-association-line__visual')]
    .map((line) => {
      const coordinate = (name: string) => Number(line.getAttribute(name));
      const polarity = line.classList.contains(
        'crop-association-line__visual--detrimental'
      )
        ? 'detrimental'
        : 'beneficial';
      return lineKey(
        { x: coordinate('x1'), y: coordinate('y1') },
        { x: coordinate('x2'), y: coordinate('y2') },
        polarity
      );
    })
    .toSorted();
}

describe('Location layout request budget', () => {
  let scenario: LayoutBudgetScenario;
  let fetchMock: FetchMock;

  beforeEach(() => {
    scenario = buildLayoutBudgetScenario();
    fetchMock = stubFetchByRequest((url) => scenario.respond(url));
    stubPointerCapture();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    restorePointerCapture();
  });

  it('reads the layout, plants and relations once each and no crops when entering the location', async () => {
    renderLayout(BUDGET_LOCATION_ID, persistentQueryClient());

    await waitForLinesOf(scenario.first);

    expect(readCounts(fetchMock)).toEqual({
      layout: 1,
      plantInstances: 0,
      plants: 1,
      plantRelations: 1
    });
    expect(lastReadIds(fetchMock, 'plants')).toEqual(scenario.first.plantIds);
    expect(lastReadIds(fetchMock, 'plantRelations')).toEqual(
      scenario.first.plantIds
    );
    for (const url of requestUrls(fetchMock)) {
      const kind = (Object.keys(READ_PATHS) as ReadKind[]).find(
        (candidate) => pathOf(url) === READ_PATHS[candidate]
      );
      if (kind)
        expect(idsOf(url, kind).length).toBeLessThanOrEqual(
          MAX_IDS_PER_REQUEST
        );
    }
    expect(readUrls(fetchMock, 'plantRelations')[0]).not.toContain('include');
    expect(
      requestUrls(fetchMock).some((url) => url.includes('companionGraph'))
    ).toBe(false);
  });

  it('draws the same association lines as reading the relations plant by plant', async () => {
    renderLayout(BUDGET_LOCATION_ID, persistentQueryClient());

    await waitForLinesOf(scenario.first);

    const expected = expectedLineKeys(scenario, scenario.first);
    expect(expected.length).toBeGreaterThan(0);
    await waitFor(() => expect(renderedLineKeys()).toEqual(expected));
  });

  it('reads only the five new plants when opening a second location', async () => {
    const queryClient = persistentQueryClient();
    const firstView = renderLayout(BUDGET_LOCATION_ID, queryClient);
    await waitForLinesOf(scenario.first);
    firstView.unmount();
    const before = readCounts(fetchMock);

    renderLayout(SECOND_BUDGET_LOCATION_ID, queryClient);
    await waitForLinesOf(scenario.second);

    const newPlantIds = [26, 27, 28, 29, 30].map(budgetPlantId);
    expect(readCounts(fetchMock)).toEqual({
      layout: before.layout + 1,
      plantInstances: before.plantInstances,
      plants: before.plants + 1,
      plantRelations: before.plantRelations + 1
    });
    expect(lastReadIds(fetchMock, 'plants')).toEqual(newPlantIds);
    expect(lastReadIds(fetchMock, 'plantRelations')).toEqual(newPlantIds);
  });

  it('reads only the layout again after saving without new plants', async () => {
    const user = userEvent.setup();
    renderLayout(BUDGET_LOCATION_ID, persistentQueryClient());
    await waitForLinesOf(scenario.first);
    await user.click(screen.getByRole('radio', { name: 'Sembrar' }));
    await user.click(
      screen.getByRole('button', { name: /Seleccionar y mover en grupo/ })
    );
    await user.click(
      screen.getByRole('button', { name: /^Planta 01 en 25, 25 centímetros/ })
    );
    await user.click(
      screen.getByRole('button', { name: 'Eliminar seleccionadas' })
    );
    const before = readCounts(fetchMock);

    await user.click(screen.getByRole('button', { name: /Guardar cambios/ }));

    await waitFor(() =>
      expect(readCounts(fetchMock).layout).toBe(before.layout + 1)
    );
    await flushBatchedReads();
    expect(readCounts(fetchMock)).toEqual({
      ...before,
      layout: before.layout + 1
    });
    expect(
      fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE')
    ).toHaveLength(1);
  });

  it('reads the relations of every plant in one batch after a relation changes', async () => {
    const queryClient = persistentQueryClient();
    renderLayout(BUDGET_LOCATION_ID, queryClient);
    await waitForLinesOf(scenario.first);
    const before = readCounts(fetchMock);

    await act(() => invalidatePlantRelationQueries(queryClient));

    await waitFor(() =>
      expect(readCounts(fetchMock).plantRelations).toBe(
        before.plantRelations + 1
      )
    );
    await flushBatchedReads();
    expect(readCounts(fetchMock)).toEqual({
      ...before,
      plantRelations: before.plantRelations + 1
    });
    expect(lastReadIds(fetchMock, 'plantRelations')).toEqual(
      scenario.first.plantIds
    );
  });

  it('reads one plant and its relations in one batch after that plant changes', async () => {
    const queryClient = persistentQueryClient();
    const editedPlantId = budgetPlantId(7);
    renderLayout(BUDGET_LOCATION_ID, queryClient);
    await waitForLinesOf(scenario.first);
    const before = readCounts(fetchMock);

    await act(() => invalidatePlantQueries(queryClient, editedPlantId));

    await waitFor(() =>
      expect(readCounts(fetchMock).plantRelations).toBe(
        before.plantRelations + 1
      )
    );
    await flushBatchedReads();
    expect(readCounts(fetchMock)).toEqual({
      ...before,
      plants: before.plants + 1,
      plantRelations: before.plantRelations + 1
    });
    expect(lastReadIds(fetchMock, 'plants')).toEqual([editedPlantId]);
    expect(lastReadIds(fetchMock, 'plantRelations')).toEqual([editedPlantId]);
  });
});
