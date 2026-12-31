import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getLocationLayout } from '../../../../src/services/locations.service';
import {
  batchUpdatePlantInstances,
  transplantPlantInstances
} from '../../../../src/services/plantInstances.service';
import type { LayoutCrop } from '../../../../src/types/Location/LocationLayout';
import {
  buildGroundBed,
  buildInteractionGarden,
  buildSeedbed,
  GARDEN_IDS
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildLayoutCrop } from '../../../fixtures/locations/buildLocationLayout';
import { placeTransplant } from '../../../test-utils/interactionTransplantPage';
import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
});

vi.mock('../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

beforeEach(stubLayoutPage);

afterEach(restoreLayoutPage);

type User = Awaited<ReturnType<typeof placeTransplant>>['user'];

const mockedTransplant = vi.mocked(transplantPlantInstances);

const SEEDS = [0, 1, 2].map((index) =>
  buildLayoutCrop({
    id: `44444444-4444-4444-8444-44444444446${index}`,
    plantId: 'plant-2',
    position: { x: 49.8 + index * 0.2, y: 50 },
    holeId: GARDEN_IDS.hole,
    version: 1
  })
);
const SEED_IDS = SEEDS.map(({ id }) => id);
const PLACES = [
  { x: 20, y: 40 },
  { x: 90, y: 200 }
];

function gardenWith(
  seeds: readonly LayoutCrop[],
  planted: readonly LayoutCrop[] = []
) {
  return buildInteractionGarden({
    placedBeds: [
      buildGroundBed(planted),
      { ...buildSeedbed(seeds), name: 'Semillero 1' }
    ]
  });
}

async function askAboutTheThird() {
  const page = await placeTransplant(undefined, {
    source: /^Golpe de 3 semillas/,
    destination: /^Suelo/,
    layout: gardenWith(SEEDS)
  });
  await page.user.keyboard('p');
  PLACES.forEach((point) => tapAt(point));
  await page.user.click(namedButton('Confirmar trasplante'));
  const question = screen.getByRole('dialog', {
    name: 'Has colocado 2 de 3 plantas'
  });
  return { ...page, question };
}

function placementBar(): HTMLElement {
  return screen.getByRole('toolbar', {
    name: 'Colocar el trasplante en Suelo'
  });
}

function placedCrops(): NodeListOf<Element> {
  return layoutCanvas().querySelectorAll('.transplant-placement-layer__crop');
}

function serveReload(
  planted: readonly LayoutCrop[],
  left: readonly LayoutCrop[]
) {
  mockedTransplant.mockResolvedValue([]);
  vi.mocked(getLocationLayout).mockResolvedValue({
    layout: gardenWith(left, planted),
    etag: '"2"'
  });
}

describe('LocationLayoutPage - confirming with crops left to place', () => {
  it('asks over the bar and the placed crops', async () => {
    const { question } = await askAboutTheThird();

    expect(question).toHaveAccessibleDescription(
      '¿Qué hacemos con la que falta?'
    );
    expect(placementBar()).toBeInTheDocument();
    expect(placedCrops()).toHaveLength(2);
    expect(namedButton('Individual')).toBeDisabled();
    expect(mockedTransplant).not.toHaveBeenCalled();
  });

  it('leaves the third crop selected in its bed', async () => {
    const { user, question } = await askAboutTheThird();
    serveReload(
      SEEDS.slice(0, 2).map((seed, index) => ({
        ...seed,
        position: PLACES[index]
      })),
      SEEDS.slice(2)
    );

    await user.click(
      within(question).getByRole('button', {
        name: 'Dejarla en «Semillero 1»'
      })
    );

    const selectionBar = await screen.findByRole('toolbar', {
      name: /acciones/i
    });
    expect(
      within(selectionBar).getByText('1 planta seleccionada')
    ).toBeInTheDocument();
    expect(mockedTransplant.mock.calls[0][0].items).toEqual(
      SEED_IDS.slice(0, 2).map((id, index) => ({
        id,
        version: 1,
        bedId: GARDEN_IDS.ground,
        position: PLACES[index]
      }))
    );
    expect(
      screen.getByText(
        '2 plantas trasplantadas a Suelo. 1 sigue en Semillero 1'
      )
    ).toBeInTheDocument();
  });

  it('brings the third crop without a place and selects nothing', async () => {
    const { user, question } = await askAboutTheThird();
    serveReload([], []);

    await user.click(
      within(question).getByRole('button', { name: 'Llevarla sin colocar' })
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('toolbar', { name: /^Colocar el trasplante/ })
      ).not.toBeInTheDocument()
    );
    expect(
      mockedTransplant.mock.calls[0][0].items.map(({ id, position }) => [
        id,
        position
      ])
    ).toEqual([
      [SEED_IDS[0], PLACES[0]],
      [SEED_IDS[1], PLACES[1]],
      [SEED_IDS[2], undefined]
    ]);
    expect(screen.queryByText(/seleccionadas?$/)).not.toBeInTheDocument();
  });

  it.each([
    ['a single Escape', (user: User) => user.keyboard('{Escape}')],
    [
      'the close button',
      (user: User, question: HTMLElement) =>
        user.click(
          within(question).getByRole('button', { name: 'Cerrar ventana' })
        )
    ],
    [
      'a click outside',
      (user: User, question: HTMLElement) =>
        user.click(
          within(question.parentElement ?? question).getAllByRole('button', {
            hidden: true
          })[0]
        )
    ]
  ])('goes back to the placement with %s', async (_label, dismiss) => {
    const { user, question } = await askAboutTheThird();

    await dismiss(user, question);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      within(placementBar()).getByText('Queda 1 por colocar')
    ).toBeInTheDocument();
    expect(placedCrops()).toHaveLength(2);
    expect(mockedTransplant).not.toHaveBeenCalled();
  });

  it.each(['p', 'h', 'd', 't', 'f', '{Delete}', '{Meta>}s{/Meta}'])(
    'does nothing behind the question with %s',
    async (key) => {
      const { user, question } = await askAboutTheThird();
      const pressed = () =>
        screen
          .getAllByRole('button', { hidden: true })
          .map((button) => button.getAttribute('aria-pressed'));
      const before = pressed();
      const plan = layoutCanvas().innerHTML;

      await user.keyboard(key);

      expect(question).toBeInTheDocument();
      expect(pressed()).toEqual(before);
      expect(layoutCanvas().innerHTML).toBe(plan);
      expect(vi.mocked(batchUpdatePlantInstances)).not.toHaveBeenCalled();
      expect(mockedTransplant).not.toHaveBeenCalled();
    }
  );

  it('asks for another destination when the bed disappears during the question', async () => {
    const { refresh } = await askAboutTheThird();

    await refresh(
      buildInteractionGarden({
        placedBeds: [{ ...buildSeedbed(SEEDS), name: 'Semillero 1' }]
      })
    );

    expect(
      await screen.findByRole('dialog', { name: 'Trasplantar 3 cultivos' })
    ).toBeInTheDocument();
  });
});
