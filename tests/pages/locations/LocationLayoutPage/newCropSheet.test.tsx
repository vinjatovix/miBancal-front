import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { expectNoAxeViolations } from '../../../test-utils/axe';
import {
  chooseOrigin,
  ORIGIN_NAMES,
  originQuestion
} from '../../../test-utils/cropOriginField';
import { emulateMobile } from '../../../test-utils/emulateMobile';
import {
  finishPlacing,
  namedButton,
  NEW_CROP_SHEET,
  PLACING_BAR,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  startPlacing,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import {
  dayField,
  freezeToday,
  DAY_REQUIRED,
  openEmptyGarden,
  savedSowingDays,
  SEEDS_LABEL,
  setDay,
  SOWING_DAYS
} from '../../../test-utils/sowingDayPage';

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

const PLACE = 'Colocar Albahaca';
const PLANTED_REQUIRED = 'Elige el día en que se plantó';
const PATTERNS = 'Brochas de siembra';
const FIRST_POINT = { x: 20, y: 40 };
const SECOND_POINT = { x: 20, y: 90 };
const SEEDBED_POINT = { x: 270, y: 80 };
const UNDO = 'Deshacer';

async function chooseBasil(bedId: string | null = GARDEN_IDS.ground) {
  const user = await openEmptyGarden(bedId);
  await user.click(namedButton('Sembrar Albahaca'));
  return user;
}

function sheet(): HTMLElement {
  return screen.getByRole('dialog', { name: NEW_CROP_SHEET });
}

function querySheet(): HTMLElement | null {
  return screen.queryByRole('dialog', { name: NEW_CROP_SHEET });
}

function placingBar(): HTMLElement {
  return screen.getByRole('region', { name: PLACING_BAR });
}

beforeEach(() => {
  stubLayoutPage();
  freezeToday();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

describe('LocationLayoutPage - data of a new crop on a mobile', () => {
  beforeEach(() => emulateMobile());

  it('asks for the day and the origin before placing', async () => {
    await chooseBasil();

    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(
      within(sheet()).getByRole('heading', { name: 'Albahaca' })
    ).toBeVisible();
    expect(sheet()).toContainElement(dayField());
    expect(sheet()).toContainElement(originQuestion());
    expect(screen.queryByLabelText(SEEDS_LABEL)).toBeNull();
    expect(screen.queryByRole('region', { name: PLACING_BAR })).toBeNull();
  });

  it('asks for the seeds per hole too in a seedbed', async () => {
    const user = await chooseBasil(GARDEN_IDS.seedbed);

    const seeds = await within(sheet()).findByLabelText(SEEDS_LABEL);
    await waitFor(() => expect(seeds).toBeEnabled());
    await user.clear(seeds);

    expect(namedButton(PLACE)).toHaveAttribute('aria-disabled', 'true');
    expect(namedButton(PLACE)).toHaveAccessibleDescription(/\S/);
  });

  it('goes back to the catalog to choose another plant', async () => {
    const user = await chooseBasil();

    await user.click(namedButton('Elegir otra'));

    expect(querySheet()).toBeNull();
    expect(screen.getByRole('searchbox')).toBeVisible();
  });

  it('releases the plant when the sheet is closed', async () => {
    const user = await chooseBasil();

    await user.keyboard('{Escape}');

    expect(querySheet()).toBeNull();
    expect(screen.queryByRole('region', { name: PLACING_BAR })).toBeNull();
    expect(namedButton('Catálogo')).toHaveFocus();
  });

  it('says why nothing can be placed without a day', async () => {
    const user = await chooseBasil();

    setDay('');
    await user.click(namedButton(PLACE));

    expect(namedButton(PLACE)).toHaveAccessibleDescription(DAY_REQUIRED);
    expect(sheet()).toBeVisible();
  });

  it('says why a seedling without its day cannot be placed', async () => {
    const user = await chooseBasil();

    await chooseOrigin(user, ORIGIN_NAMES.boughtSeedling);

    expect(namedButton(PLACE)).toHaveAccessibleDescription(PLANTED_REQUIRED);
  });

  it('has no accessibility violations', async () => {
    await chooseBasil();

    await expect(expectNoAxeViolations(sheet())).resolves.toBeUndefined();
  });
});

describe('LocationLayoutPage - placing a new crop on a mobile', () => {
  beforeEach(() => emulateMobile());

  it('leaves only the plan and the placing tools', async () => {
    const user = await chooseBasil();
    await chooseOrigin(user, ORIGIN_NAMES.seed);
    await startPlacing(user);

    expect(placingBar()).toHaveTextContent('Coloca Albahaca en Suelo');
    expect(placingBar()).toHaveTextContent('Hoy · Semilla');
    expect(screen.getByRole('toolbar', { name: PATTERNS })).toBeVisible();
    expect(namedButton(UNDO)).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Catálogo' })).toBeNull();
    await expectNoAxeViolations(placingBar());
  });

  it('asks for the bed first and offers the brushes once it is chosen', async () => {
    const user = await chooseBasil(null);
    await startPlacing(user);

    expect(placingBar()).toHaveTextContent('Toca el bancal donde va: Albahaca');
    expect(screen.queryByRole('toolbar', { name: PATTERNS })).toBeNull();

    tapAt(FIRST_POINT);

    expect(placingBar()).toHaveTextContent('Coloca Albahaca en Suelo');
    expect(screen.getByRole('toolbar', { name: PATTERNS })).toBeVisible();
  });

  it('says that a row is drawn by dragging', async () => {
    const user = await chooseBasil();
    await startPlacing(user);

    await user.click(namedButton('Hilera simple'));

    expect(placingBar()).toHaveTextContent(
      'Arrastra el dedo por Suelo: Albahaca'
    );
  });

  it('counts what is placed and undoes it', async () => {
    const user = await chooseBasil();
    await startPlacing(user);
    await user.click(namedButton('Individual'));

    tapAt(FIRST_POINT);
    expect(placingBar()).toHaveTextContent('Albahaca: 1 colocado');
    tapAt(SECOND_POINT);
    expect(placingBar()).toHaveTextContent('Albahaca: 2 colocados');
    expect(screen.queryByText('Se colocó 1 planta')).toBeNull();

    await user.click(namedButton(UNDO));
    await user.click(namedButton(UNDO));
    expect(placingBar()).toHaveTextContent('Coloca Albahaca en Suelo');
    expect(namedButton(UNDO)).toBeDisabled();
  });

  it('keeps what was placed and its day when it ends', async () => {
    const user = await chooseBasil();
    setDay(SOWING_DAYS.yesterday);
    await startPlacing(user);
    await user.click(namedButton('Individual'));
    tapAt(FIRST_POINT);

    await finishPlacing(user);

    expect(screen.queryByRole('region', { name: PLACING_BAR })).toBeNull();
    expect(savePlantingButton()).toHaveAccessibleName('Guardar 1');
    expect(namedButton('Catálogo')).toHaveFocus();
    expect(await savedSowingDays(user)).toEqual([SOWING_DAYS.yesterday]);
  });

  it('counts only what is placed with this plant', async () => {
    const user = await chooseBasil();
    await startPlacing(user);
    await user.click(namedButton('Individual'));
    tapAt(FIRST_POINT);
    await finishPlacing(user);

    await showCatalog(user);
    await user.click(namedButton('Sembrar Pimiento'));
    await startPlacing(user);

    expect(placingBar()).toHaveTextContent('Coloca Pimiento en Suelo');
    expect(namedButton(UNDO)).toBeDisabled();
  });

  it('places holes in a seedbed without patterns', async () => {
    const user = await chooseBasil(GARDEN_IDS.seedbed);
    await waitFor(() =>
      expect(screen.getByLabelText(SEEDS_LABEL)).toBeEnabled()
    );

    await startPlacing(user);

    expect(placingBar()).toBeVisible();
    expect(screen.queryByRole('toolbar', { name: PATTERNS })).toBeNull();
  });

  it('asks for the seeds per hole when the seedbed is touched while placing', async () => {
    const user = await chooseBasil(null);
    await startPlacing(user);
    expect(screen.queryByLabelText(SEEDS_LABEL)).toBeNull();

    tapAt(SEEDBED_POINT);
    const seeds = within(placingBar()).getByLabelText(SEEDS_LABEL);
    await waitFor(() => expect(seeds).toBeEnabled());
    await user.clear(seeds);
    await user.type(seeds, '4');
    tapAt(SEEDBED_POINT);

    expect(namedButton('Golpe de 4 semillas')).toBeInTheDocument();
    expect(placingBar()).toHaveTextContent('Albahaca: 4 colocados');
  });
});

it('shows the fields in the column on a desktop', async () => {
  await chooseBasil();

  expect(dayField()).toBeVisible();
  expect(querySheet()).toBeNull();
});
