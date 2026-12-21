import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/cultivationLog';
import LogCropPicker, {
  type LogCropPickerProps
} from '../../../../src/pages/cultivationLog/components/LogCropPicker/LogCropPicker';
import {
  LOG_CROP_ID,
  LOG_RETIRED_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildLogCropInstance,
  buildLogIndex
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';

const TODAY = '2026-12-09';
const CHOOSE_PLANT = t('cultivationLog.form.errors.plantInstanceGroup');

const garden = buildLogIndex({
  beds: [
    buildLogBed({
      plantInstances: [
        buildLogCropInstance(),
        buildLogCropInstance({ id: 'basil-1', variety: 'Genovesa' }),
        buildLogCropInstance({
          id: 'basil-2',
          variety: 'Genovesa',
          sownAt: '2026-05-10'
        })
      ]
    })
  ],
  kept: [buildCropHistoryEntry()]
});

function renderPicker(
  overrides: Partial<LogCropPickerProps> = {}
): ReturnType<typeof vi.fn<(plantInstanceId: string) => void>> {
  const onChange = vi.fn<(plantInstanceId: string) => void>();

  function Harness() {
    const [value, setValue] = useState(overrides.value ?? '');
    return (
      <LogCropPicker
        activeGroups={garden.activeGroups}
        retiredGroups={garden.retiredGroups}
        today={TODAY}
        placeholder="Elige"
        {...overrides}
        value={value}
        onChange={(plantInstanceId) => {
          setValue(plantInstanceId);
          onChange(plantInstanceId);
        }}
      />
    );
  }

  render(<Harness />);
  return onChange;
}

function cropSelect(): HTMLElement {
  return screen.getByRole('combobox', { name: 'Cultivo' });
}

function plantSelect(): HTMLElement {
  return screen.getByRole('combobox', { name: 'Planta' });
}

function optionTexts(container: HTMLElement): (string | null)[] {
  return within(container)
    .getAllByRole('option')
    .map((option) => option.textContent);
}

describe('LogCropPicker', () => {
  it('lists the active crops before the retired ones', () => {
    renderPicker();

    const groups = within(cropSelect()).getAllByRole('group');
    expect(groups.map((group) => group.getAttribute('label'))).toEqual([
      'Activos',
      'Retirados'
    ]);
    expect(optionTexts(groups[0])).toEqual([
      'Tomate · Cherry · sembrado el 3 de abril',
      'Tomate · Genovesa · 2 plantas'
    ]);
    expect(optionTexts(groups[1])).toEqual(['Judía · sembrado el 3 de abril']);
  });

  it('hides an empty group', () => {
    renderPicker({ retiredGroups: [] });

    expect(
      within(cropSelect()).getByRole('group', { name: 'Activos' })
    ).toBeInTheDocument();
    expect(
      within(cropSelect()).queryByRole('group', { name: 'Retirados' })
    ).not.toBeInTheDocument();
  });

  it('chooses the only crop of a group directly', async () => {
    const onChange = renderPicker();

    await userEvent.selectOptions(
      cropSelect(),
      'Judía · sembrado el 3 de abril'
    );

    expect(onChange).toHaveBeenLastCalledWith(LOG_RETIRED_CROP_ID);
    expect(
      screen.queryByRole('combobox', { name: 'Planta' })
    ).not.toBeInTheDocument();
  });

  it('asks for the plant of a group with several', async () => {
    const onChange = renderPicker({ plantHint: 'Elige la tuya' });

    await userEvent.selectOptions(
      cropSelect(),
      'Tomate · Genovesa · 2 plantas'
    );

    expect(onChange).toHaveBeenLastCalledWith('');
    expect(optionTexts(plantSelect())).toEqual([
      'Elige una opción',
      'Planta 1 · sembrada el 3 de abril',
      'Planta 2 · sembrada el 10 de mayo'
    ]);
    expect(plantSelect()).toHaveAccessibleDescription('Elige la tuya');

    await userEvent.selectOptions(
      plantSelect(),
      'Planta 2 · sembrada el 10 de mayo'
    );

    expect(onChange).toHaveBeenLastCalledWith('basil-2');
    expect(cropSelect()).toHaveDisplayValue('Tomate · Genovesa · 2 plantas');
  });

  it('keeps the group when the plant is taken back', async () => {
    const onChange = renderPicker({ value: 'basil-1' });

    await userEvent.selectOptions(plantSelect(), 'Elige una opción');

    expect(onChange).toHaveBeenLastCalledWith('');
    expect(cropSelect()).toHaveDisplayValue('Tomate · Genovesa · 2 plantas');
  });

  it('links the error to the crop', () => {
    renderPicker({ error: 'Elige un cultivo.' });

    expect(cropSelect()).toBeInvalid();
    expect(cropSelect()).toHaveAccessibleDescription('Elige un cultivo.');
    expect(screen.getByRole('alert')).toHaveTextContent('Elige un cultivo.');
  });

  it('links the error to the plant when only the plant is missing', async () => {
    renderPicker({ error: 'Elige un cultivo.' });

    await userEvent.selectOptions(
      cropSelect(),
      'Tomate · Genovesa · 2 plantas'
    );

    expect(cropSelect()).toBeValid();
    expect(plantSelect()).toBeInvalid();
    expect(plantSelect()).toHaveAccessibleDescription(CHOOSE_PLANT);
  });

  it('adds the name of the bed when asked', () => {
    renderPicker({ bedNames: garden.bedsById, value: LOG_CROP_ID });

    expect(cropSelect()).toHaveDisplayValue(
      'Tomate · Cherry · sembrado el 3 de abril · Bancal norte'
    );
  });

  it('shows a chosen crop that is not among the options', () => {
    renderPicker({ value: 'gone', unlistedLabel: 'Cultivo no disponible' });

    expect(cropSelect()).toHaveDisplayValue('Cultivo no disponible');
  });

  it('waits for the crops to load', () => {
    renderPicker({ isLoading: true, activeGroups: [], retiredGroups: [] });

    expect(cropSelect()).toBeDisabled();
    expect(cropSelect()).toHaveDisplayValue('Cargando…');
  });
});
