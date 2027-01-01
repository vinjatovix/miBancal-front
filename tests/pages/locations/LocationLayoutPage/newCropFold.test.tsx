import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { expectNoAxeViolations } from '../../../test-utils/axe';
import {
  chooseOrigin,
  ORIGIN_NAMES,
  originOption,
  originQuestion
} from '../../../test-utils/cropOriginField';
import { emulateMobile } from '../../../test-utils/emulateMobile';
import {
  goToMode,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import {
  dayField,
  freezeToday,
  openEmptyGarden,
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

const CHANGE = 'Cambiar el día y el origen';
const DONE = 'Listo';
const PLANTED_REQUIRED = 'Elige el día en que se plantó';
const FIRST_POINT = { x: 20, y: 40 };

async function sowBasil(bedId: string = GARDEN_IDS.ground) {
  const user = await openEmptyGarden(bedId);
  await user.click(namedButton('Sembrar Albahaca'));
  return user;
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

describe('LocationLayoutPage - data of the new crops on a mobile', () => {
  beforeEach(() => emulateMobile());

  it.each([
    ['a bed', GARDEN_IDS.ground, 'Hoy · Otro'],
    ['a seedbed', GARDEN_IDS.seedbed, 'Hoy · Semilla']
  ])('starts folded in one line in %s', async (_label, bedId, summary) => {
    await sowBasil(bedId);

    expect(screen.getByText(summary)).toBeVisible();
    expect(namedButton(CHANGE)).toHaveAttribute('aria-expanded', 'false');
    expect(dayField()).not.toBeVisible();
  });

  it('keeps the seeds per hole at hand while folded', async () => {
    await sowBasil(GARDEN_IDS.seedbed);

    await waitFor(() =>
      expect(screen.getByLabelText(SEEDS_LABEL)).toBeVisible()
    );
  });

  it('opens and folds the fields with one button that keeps the focus', async () => {
    const user = await sowBasil();
    const toggle = namedButton(CHANGE);

    await user.click(toggle);
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAccessibleName(DONE);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const fields = document.getElementById(
      toggle.getAttribute('aria-controls') ?? ''
    );
    expect(fields).toContainElement(dayField());
    expect(fields).toContainElement(originQuestion());

    setDay(SOWING_DAYS.yesterday);
    await chooseOrigin(user, ORIGIN_NAMES.seed);
    await user.click(toggle);

    expect(toggle).toHaveFocus();
    expect(dayField()).not.toBeVisible();
    expect(screen.getByText('24 dic 2026 · Semilla')).toBeVisible();

    await user.click(toggle);
    expect(dayField()).toHaveValue(SOWING_DAYS.yesterday);
    expect(originOption(ORIGIN_NAMES.seed)).toBeChecked();
  });

  it('says in the folded line why nothing can be placed, and so does the stroke', async () => {
    const user = await sowBasil();
    await user.click(namedButton(CHANGE));
    await chooseOrigin(user, ORIGIN_NAMES.boughtSeedling);
    await user.click(namedButton(DONE));

    expect(screen.getByText('Hoy · Plantón')).toBeVisible();
    expect(namedButton(CHANGE)).toHaveAccessibleDescription(PLANTED_REQUIRED);
    tapAt(FIRST_POINT);

    const toasts = await screen.findByRole('region', {
      name: 'Notificaciones del sistema'
    });
    expect(within(toasts).getByText(PLANTED_REQUIRED)).toBeInTheDocument();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('leaves the reason to the open fields', async () => {
    const user = await sowBasil();
    await user.click(namedButton(CHANGE));

    await chooseOrigin(user, ORIGIN_NAMES.boughtSeedling);

    expect(namedButton(DONE)).not.toHaveAccessibleDescription();
    expect(screen.getAllByText(PLANTED_REQUIRED)).toHaveLength(1);
  });

  it('starts folded again after leaving the sowing mode', async () => {
    const user = await sowBasil();
    await user.click(namedButton(CHANGE));

    await goToMode(user, MODE_NAMES.position);
    await goToMode(user, MODE_NAMES.plants);
    await user.click(namedButton('Catálogo botánico'));
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));

    expect(namedButton(CHANGE)).toHaveAttribute('aria-expanded', 'false');
  });

  it('says in the folded line that the sowing day is missing', async () => {
    await sowBasil();

    fireEvent.change(dayField(), { target: { value: '' } });

    expect(screen.getByText('Sin día · Otro')).toBeVisible();
    expect(namedButton(CHANGE)).toHaveAccessibleDescription(
      'Elige el día de siembra'
    );
  });

  it('has no accessibility violations folded or open', async () => {
    const user = await sowBasil();
    const bar = screen.getByRole('toolbar', { name: 'Brochas de siembra' });

    await expectNoAxeViolations(bar);
    await user.click(namedButton(CHANGE));
    expect(originQuestion()).toBeVisible();
    await expectNoAxeViolations(bar);
  });
});

it('shows the fields without a fold on a desktop', async () => {
  await sowBasil();

  expect(dayField()).toBeVisible();
  expect(screen.queryByRole('button', { name: CHANGE })).toBeNull();
});
