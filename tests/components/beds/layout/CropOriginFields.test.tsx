import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import CropOriginFields, {
  type CropOriginControl
} from '../../../../src/components/beds/layout/CropOriginFields/CropOriginFields';
import { CROP_ORIGINS } from '../../../../src/shared/utils/cropOrigin';
import {
  buildFieldControl,
  buildOriginControl
} from '../../../test-utils/cropDetailsCardProps';
import {
  chooseOrigin,
  ORIGIN_NAMES,
  ORIGIN_NOTICES,
  ORIGIN_TEXTS,
  originOption,
  originQuestion
} from '../../../test-utils/cropOriginField';
import type { CropFieldLock } from '../../../../src/components/beds/layout/CropDetailsCard/cropFieldLock';
import {
  expectReadOnly,
  LOADING_LOCK,
  SAVING_LOCK
} from '../../../test-utils/cropFieldLocks';

const PLANTED_LABEL = 'Día en que se plantó';
const ESTIMATED_LABEL = 'La fecha de siembra es estimada';
const NURSERY_LABEL = 'Vivero';

const nurseryField = () => screen.getByRole('textbox', { name: NURSERY_LABEL });

function renderOrigin(
  overrides: Partial<CropOriginControl> = {},
  lock?: CropFieldLock
): CropOriginControl {
  const origin = buildOriginControl(overrides);
  render(<CropOriginFields origin={origin} today="2026-12-25" lock={lock} />);
  return origin;
}

describe('CropOriginFields', () => {
  it('offers the three origins, marks the current one and reports another', async () => {
    const { onChange } = renderOrigin();

    expect(screen.getAllByRole('radio')).toEqual(
      Object.values(ORIGIN_NAMES).map(originOption)
    );
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
    await chooseOrigin(userEvent.setup(), ORIGIN_NAMES.seed);

    expect(onChange).toHaveBeenCalledExactlyOnceWith(CROP_ORIGINS.seed);
  });

  it('asks for the planting day of a bought seedling and whether its sowing is estimated', () => {
    renderOrigin({ value: CROP_ORIGINS.boughtSeedling });

    expect(screen.getByLabelText(PLANTED_LABEL)).toBeEnabled();
    expect(
      screen.getByRole('checkbox', { name: ESTIMATED_LABEL })
    ).toBeEnabled();
  });

  it.each([CROP_ORIGINS.seed, CROP_ORIGINS.other])(
    'asks for no planting day with the origin %s',
    (value) => {
      renderOrigin({ value });

      expect(screen.queryByLabelText(PLANTED_LABEL)).not.toBeInTheDocument();
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    }
  );

  it.each([
    ['logsSowing', CROP_ORIGINS.seed, ORIGIN_NAMES.seed],
    ['leavesLog', CROP_ORIGINS.other, ORIGIN_NAMES.other],
    ['removesLot', CROP_ORIGINS.boughtSeedling, ORIGIN_NAMES.boughtSeedling]
  ] as const)(
    'announces %s once, only in the description of its option',
    (notice, value, name) => {
      renderOrigin({ value, notices: { [value]: [ORIGIN_NOTICES[notice]] } });

      const announced = screen
        .getAllByRole('status')
        .map(({ textContent }) => textContent)
        .filter(Boolean);
      expect(announced).toEqual([ORIGIN_TEXTS[notice]]);
      Object.values(ORIGIN_NAMES).forEach((other) =>
        expect(originOption(other)).toHaveAccessibleDescription(
          other === name ? ORIGIN_TEXTS[notice] : ''
        )
      );
    }
  );

  it.each([
    ['logsPlanting', true, false],
    ['waitsPlanting', true, false],
    ['leavesLog', true, true],
    ['leavesPlantingLog', true, true],
    ['removesLot', false, false]
  ] as const)(
    'gives %s a sign: %s, and highlights it as a warning: %s',
    (notice, hasSign, isWarning) => {
      renderOrigin({
        value: CROP_ORIGINS.boughtSeedling,
        notices: { boughtSeedling: [ORIGIN_NOTICES[notice]] }
      });

      const line = screen.getByText(ORIGIN_NOTICES[notice].text).parentElement;
      expect(line?.querySelector('svg') !== null).toBe(hasSign);
      expect(
        line?.classList.contains('crop-origin-fields__notice--warning')
      ).toBe(isWarning);
    }
  );

  it('keeps an edited planting day and its error with several origins', () => {
    renderOrigin({
      value: null,
      hint: 'Varios valores',
      showsSeedling: true,
      plantedDay: buildFieldControl({
        value: '2026-11-01',
        error: { message: 'Es anterior a la siembra', takesFocus: false }
      })
    });

    Object.values(ORIGIN_NAMES).forEach((name) =>
      expect(originOption(name)).not.toBeChecked()
    );
    expect(originQuestion()).toHaveAccessibleDescription('Varios valores');
    expect(screen.getByLabelText(PLANTED_LABEL)).toHaveValue('2026-11-01');
    expect(screen.getByLabelText(PLANTED_LABEL)).toHaveAccessibleDescription(
      'Es anterior a la siembra'
    );
  });

  it('reports the nursery of a bought seedling', async () => {
    const { nursery } = renderOrigin({ value: CROP_ORIGINS.boughtSeedling });

    await userEvent.type(nurseryField(), 'V');

    expect(nursery.onChange).toHaveBeenCalledExactlyOnceWith('V');
  });

  it('explains several nurseries and offers to erase them all', async () => {
    const eraseAll = { isPending: false, onToggle: vi.fn() };
    renderOrigin({
      value: CROP_ORIGINS.boughtSeedling,
      nursery: buildFieldControl({ isMixed: true, eraseAll })
    });
    expect(nurseryField()).toHaveAccessibleDescription('Varios valores');

    await userEvent.click(
      screen.getByRole('button', { name: 'Borrar en todos: Vivero' })
    );

    expect(eraseAll.onToggle).toHaveBeenCalledOnce();
  });

  it('shows the error of the nursery and moves the focus to it', () => {
    renderOrigin({
      value: CROP_ORIGINS.boughtSeedling,
      nursery: buildFieldControl({
        error: { message: 'Demasiado largo', takesFocus: true }
      })
    });

    expect(nurseryField()).toBeInvalid();
    expect(nurseryField()).toHaveAccessibleDescription('Demasiado largo');
    expect(nurseryField()).toHaveFocus();
  });

  it('locks the nursery and explains why', () => {
    renderOrigin({ value: CROP_ORIGINS.boughtSeedling }, SAVING_LOCK);

    expectReadOnly(nurseryField());
    expect(nurseryField()).toHaveAccessibleDescription(SAVING_LOCK.reason);
  });

  it('disables only the blocked option, with its reason', () => {
    const reason = ORIGIN_TEXTS.blockedFuture;
    renderOrigin({ optionBlocks: { seed: reason } });

    expect(originOption(ORIGIN_NAMES.seed)).toBeDisabled();
    expect(originOption(ORIGIN_NAMES.seed)).toHaveAccessibleDescription(reason);
    expect(originOption(ORIGIN_NAMES.boughtSeedling)).toBeEnabled();
    expect(originOption(ORIGIN_NAMES.other)).toBeEnabled();
  });

  it('disables the whole question with one reason', () => {
    const reason = ORIGIN_TEXTS.blockedArrival;
    renderOrigin({ blockReason: reason, optionBlocks: { seed: 'Futuro' } });

    screen
      .getAllByRole('radio')
      .forEach((option) => expect(option).toBeDisabled());
    expect(originQuestion()).toHaveAccessibleDescription(reason);
    expect(screen.queryByText('Futuro')).not.toBeInTheDocument();
  });

  it.each([
    ['saved', SAVING_LOCK],
    ['loaded', LOADING_LOCK]
  ])('keeps a blocked option disabled while the plan is %s', (_, lock) => {
    renderOrigin({ optionBlocks: { seed: ORIGIN_TEXTS.blockedFuture } }, lock);

    expect(originOption(ORIGIN_NAMES.seed)).toBeDisabled();
    expect(
      screen.queryByText(ORIGIN_TEXTS.blockedFuture)
    ).not.toBeInTheDocument();
  });

  it('disables every field while the data loads', () => {
    renderOrigin({ value: CROP_ORIGINS.boughtSeedling }, LOADING_LOCK);

    [
      ...screen.getAllByRole('radio'),
      screen.getByRole('checkbox'),
      screen.getByLabelText(PLANTED_LABEL)
    ].forEach((field) => expect(field).toBeDisabled());
  });

  it('locks every field and hides the notices while the plan is saved', () => {
    renderOrigin(
      {
        value: CROP_ORIGINS.boughtSeedling,
        notices: { boughtSeedling: [ORIGIN_NOTICES.removesLot] }
      },
      SAVING_LOCK
    );

    [
      ...screen.getAllByRole('radio'),
      screen.getByRole('checkbox'),
      screen.getByLabelText(PLANTED_LABEL)
    ].forEach(expectReadOnly);
    expect(originQuestion()).toHaveAccessibleDescription(SAVING_LOCK.reason);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
