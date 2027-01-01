import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogPlaceFields from '../../../../src/pages/cultivationLog/components/LogFormDialog/LogPlaceFields';
import { initialLogFormValues } from '../../../../src/pages/cultivationLog/utils/logForm';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  LOG_BED_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogGardenState } from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
import { buildPlantInstance } from '../../../fixtures/plantInstances/buildPlantInstance';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const TODAY = '2026-12-09';

describe('LogPlaceFields', () => {
  it('renders the canonical scope question and the three scope options', () => {
    const garden = buildLogGardenState();
    const values = initialLogFormValues(TODAY);

    renderWithProviders(
      <LogPlaceFields
        values={values}
        errors={{}}
        garden={garden}
        today={TODAY}
        onChange={vi.fn()}
      />
    );

    const radiogroup = screen.getByRole('radiogroup', {
      name: '¿Para qué es?'
    });
    expect(
      within(radiogroup).getByRole('radio', { name: 'Todo el bancal' })
    ).toBeInTheDocument();
    expect(
      within(radiogroup).getByRole('radio', { name: 'Un cultivo' })
    ).toBeInTheDocument();
    expect(
      within(radiogroup).getByRole('radio', { name: 'Una planta' })
    ).toBeInTheDocument();
  });

  it.each([
    ['Todo el bancal', 'bed'],
    ['Un cultivo', 'crops'],
    ['Una planta', 'instance']
  ] as const)('notifies change when selecting %s', async (name, scope) => {
    const onChange = vi.fn();
    const garden = buildLogGardenState();
    const values = {
      ...initialLogFormValues(TODAY),
      scope: scope === 'bed' ? ('instance' as const) : ('bed' as const)
    };
    const user = userEvent.setup();

    renderWithProviders(
      <LogPlaceFields
        values={values}
        errors={{}}
        garden={garden}
        today={TODAY}
        onChange={onChange}
      />
    );

    await user.click(screen.getByRole('radio', { name }));

    expect(onChange).toHaveBeenCalledWith({ scope });
  });

  it('offers retired plants apart from active ones without variety and never records both together', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const active1 = buildPlantInstance({
      id: 'tomato-live-1',
      bedId: LOG_BED_ID,
      plantId: LOG_TOMATO_ID,
      variety: undefined,
      sownAt: '2026-04-01',
      growthStatus: 'growing',
      instanceStatus: 'active'
    });
    const active2 = buildPlantInstance({
      id: 'tomato-live-2',
      bedId: LOG_BED_ID,
      plantId: LOG_TOMATO_ID,
      variety: undefined,
      sownAt: '2026-04-01',
      growthStatus: 'growing',
      instanceStatus: 'active'
    });
    const retired = buildCropHistoryEntry({
      plantInstanceId: 'tomato-retired-1',
      bedId: LOG_BED_ID,
      plantId: LOG_TOMATO_ID,
      sownAt: '2026-04-01',
      enteredAt: '2026-04-01',
      endedAt: '2026-05-15',
      removedAt: '2026-05-15T10:00:00Z',
      endReason: 'harvested'
    });
    const garden = buildLogGardenState(
      {},
      {
        beds: [
          buildBed({ id: LOG_BED_ID, plantInstances: [active1, active2] })
        ],
        kept: [retired]
      }
    );
    const values = {
      ...initialLogFormValues('2026-05-01'),
      scope: 'crops' as const,
      bedId: LOG_BED_ID,
      date: '2026-05-01'
    };

    renderWithProviders(
      <LogPlaceFields
        values={values}
        errors={{}}
        garden={garden}
        today={TODAY}
        onChange={onChange}
      />
    );

    const combobox = screen.getByRole('combobox', { name: 'Cultivo' });
    const options = within(combobox).getAllByRole('option');
    expect(options).toHaveLength(3);

    await user.selectOptions(combobox, options[1]);
    await user.selectOptions(combobox, options[2]);

    expect(
      onChange.mock.calls.map(([patch]) => patch.plantInstanceIds)
    ).toEqual([['tomato-live-1', 'tomato-live-2'], ['tomato-retired-1']]);
  });

  it('disables the crop selector when history is loading for a crop set', () => {
    const garden = buildLogGardenState({ isHistoryLoading: true });
    const values = {
      ...initialLogFormValues(TODAY),
      scope: 'crops' as const,
      bedId: LOG_BED_ID
    };

    renderWithProviders(
      <LogPlaceFields
        values={values}
        errors={{}}
        garden={garden}
        today={TODAY}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole('combobox', { name: 'Cultivo' })).toBeDisabled();
  });

  it('renders retry notice when history failed for a crop set', () => {
    const garden = buildLogGardenState({
      historyError: new Error('Network failed')
    });
    const values = {
      ...initialLogFormValues(TODAY),
      scope: 'crops' as const,
      bedId: LOG_BED_ID
    };

    renderWithProviders(
      <LogPlaceFields
        values={values}
        errors={{}}
        garden={garden}
        today={TODAY}
        onChange={vi.fn()}
      />
    );

    expect(
      screen.getByText('No hemos podido cargar los cultivos retirados.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reintentar' })
    ).toBeInTheDocument();
  });

  it('keeps retired crop with unknown variety separate when active crops have a known variety', () => {
    const active = buildPlantInstance({
      id: 'tomato-live-cherokee',
      bedId: LOG_BED_ID,
      plantId: LOG_TOMATO_ID,
      variety: 'Cherokee',
      sownAt: '2026-04-01',
      growthStatus: 'growing',
      instanceStatus: 'active'
    });
    const retired = buildCropHistoryEntry({
      plantInstanceId: 'tomato-retired-unknown',
      bedId: LOG_BED_ID,
      plantId: LOG_TOMATO_ID,
      sownAt: '2026-04-01',
      enteredAt: '2026-04-01',
      endedAt: '2026-05-15',
      removedAt: '2026-05-15T10:00:00Z',
      endReason: 'harvested'
    });
    const garden = buildLogGardenState(
      {},
      {
        beds: [buildBed({ id: LOG_BED_ID, plantInstances: [active] })],
        kept: [retired]
      }
    );
    const values = {
      ...initialLogFormValues('2026-05-01'),
      scope: 'crops' as const,
      bedId: LOG_BED_ID,
      date: '2026-05-01'
    };

    renderWithProviders(
      <LogPlaceFields
        values={values}
        errors={{}}
        garden={garden}
        today={TODAY}
        onChange={vi.fn()}
      />
    );

    const combobox = screen.getByRole('combobox', { name: 'Cultivo' });
    const optgroups = combobox.querySelectorAll('optgroup');
    expect(optgroups).toHaveLength(2);
    expect(optgroups[0]).toHaveAttribute('label', 'Activos');
    expect(optgroups[1]).toHaveAttribute('label', 'Retirados');
  });

  describe('with a crop planned for a later day', () => {
    const PLANNED_TEXT = /previstos para más adelante/;
    const planned = {
      bedId: LOG_BED_ID,
      plantId: LOG_TOMATO_ID,
      instanceStatus: 'active',
      growthStatus: 'seeded'
    } as const;

    function renderPlaces(
      scope: 'crops' | 'instance',
      date: string,
      sowingDays: readonly string[]
    ) {
      const plantInstances = sowingDays.map((sownAt, index) =>
        buildPlantInstance({ ...planned, id: `tomato-${index}`, sownAt })
      );
      renderWithProviders(
        <LogPlaceFields
          values={{
            ...initialLogFormValues(TODAY),
            scope,
            bedId: LOG_BED_ID,
            date
          }}
          errors={{}}
          garden={buildLogGardenState(
            {},
            { beds: [buildBed({ id: LOG_BED_ID, plantInstances })], kept: [] }
          )}
          today={TODAY}
          onChange={vi.fn()}
        />
      );
    }

    it.each(['crops', 'instance'] as const)(
      'explains why there is nothing to choose for %s',
      (scope) => {
        renderPlaces(scope, TODAY, ['2026-12-20']);

        expect(screen.getByText(PLANNED_TEXT)).toBeInTheDocument();
        expect(screen.queryByRole('combobox', { name: 'Cultivo' })).toBeNull();
      }
    );

    it('leaves the planned plants out of the plants to choose', () => {
      renderPlaces('instance', TODAY, [TODAY, '2026-12-20']);

      const crops = screen.getByRole('combobox', { name: 'Cultivo' });
      expect(within(crops).getAllByRole('option')).toHaveLength(2);
      expect(crops).not.toHaveTextContent('2 plantas');
    });

    it('says that there were no crops on an earlier day', () => {
      renderPlaces('crops', '2026-11-01', ['2026-12-01']);

      expect(
        screen.getByText('Ese día no había cultivos en este bancal.')
      ).toBeInTheDocument();
    });
  });
});
