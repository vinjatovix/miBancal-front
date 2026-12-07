import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import InfectionEventList from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/InfectionEventList';
import type { InfectionEvent } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildInfectionEvent,
  buildWeatherRiskDays,
  buildWeatherRiskEntryView,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const AS_OF = '2026-12-06';
const TITLE = 'Condiciones de infección: inspecciona o protege';

function ended(firstDay: string, lastDay: string): InfectionEvent {
  return buildInfectionEvent({
    firstDay,
    requirementMetOn: lastDay,
    lastDay,
    timing: 'ended'
  });
}

function renderEvents(
  infectionEvents: readonly InfectionEvent[],
  days = buildWeatherRiskDays({ day: { infection: 'notMet' } })
) {
  const entry = buildWeatherRiskEntryView({ infectionEvents, days });
  render(<InfectionEventList events={entry.events} asOf={AS_OF} />);
}

function itemTexts(list: HTMLElement): string[] {
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.textContent ?? '');
}

function visibleList(): HTMLElement {
  return screen.getAllByRole('list')[0];
}

describe('InfectionEventList', () => {
  it('titles the infection conditions', () => {
    renderEvents([buildInfectionEvent()]);

    expect(
      screen.getByRole('heading', { level: 5, name: TITLE })
    ).toBeInTheDocument();
  });

  it('shows the current and expected events in order with their timing and phrase', () => {
    renderEvents([
      buildInfectionEvent({ timing: 'underWay' }),
      buildInfectionEvent({
        firstDay: '2026-12-10',
        requirementMetOn: '2026-12-11',
        lastDay: '2026-12-12',
        timing: 'expected'
      })
    ]);

    expect(itemTexts(visibleList())).toEqual([
      'En cursoDesde el 5 de diciembre; días seguidos necesarios el 6 de diciembre (hoy); hasta el 8 de diciembre.',
      'Previstas según la previsión del tiempoDesde el 10 de diciembre; días seguidos necesarios el 11 de diciembre (dentro de 5 días); hasta el 12 de diciembre.'
    ]);
  });

  it('folds the ended events by default behind a collapsed toggle', () => {
    renderEvents([
      ended('2026-11-30', '2026-12-01'),
      ended('2026-12-02', '2026-12-03'),
      buildInfectionEvent({ timing: 'underWay' })
    ]);

    const toggle = screen.getByRole('button', {
      name: 'Condiciones de infección ya terminadas (2)'
    });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Terminaron el 1 de diciembre')).not.toBeVisible();
  });

  it('expands folded ended events via keyboard interaction', async () => {
    const user = userEvent.setup();
    renderEvents([
      ended('2026-11-30', '2026-12-01'),
      ended('2026-12-02', '2026-12-03'),
      buildInfectionEvent({ timing: 'underWay' })
    ]);
    const toggle = screen.getByRole('button', {
      name: 'Condiciones de infección ya terminadas (2)'
    });

    await user.tab();
    await user.keyboard('{Enter}');

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Terminaron el 1 de diciembre')).toBeVisible();
    expect(screen.getByText('Terminaron el 3 de diciembre')).toBeVisible();
  });

  it('shows the latest ended event and folds the rest when every event has ended', () => {
    renderEvents([
      ended('2026-11-30', '2026-12-01'),
      ended('2026-12-03', '2026-12-04')
    ]);

    expect(itemTexts(visibleList())).toEqual([
      'Terminaron el 4 de diciembreDesde el 3 de diciembre; días seguidos necesarios el 4 de diciembre (hace 2 días); hasta el 4 de diciembre.'
    ]);
    expect(
      screen.getByRole('button', {
        name: 'Condiciones de infección ya terminadas (1)'
      })
    ).toBeInTheDocument();
  });

  it('shows a single ended event without a toggle', () => {
    renderEvents([ended('2026-12-03', '2026-12-04')]);

    expect(screen.getByText('Terminaron el 4 de diciembre')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows an event with an unknown timing in view', () => {
    renderEvents([
      ended('2026-11-30', '2026-12-01'),
      buildInfectionEvent({ timing: unknownValue('paused') })
    ]);

    expect(itemTexts(visibleList())[0]).toMatch(/^Momento no disponible/);
  });

  it('explains that some day is met without the consecutive days', () => {
    renderEvents(
      [],
      buildWeatherRiskDays({
        day: { infection: 'notMet' },
        byDate: { '2026-12-03': { infection: 'met' } }
      })
    );

    expect(
      screen.getByText(
        'Algún día cumple los criterios, pero no los días seguidos necesarios para condiciones de infección.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('explains that there are no infection conditions in the days shown', () => {
    renderEvents([]);

    expect(
      screen.getByText('No hay condiciones de infección en los días mostrados.')
    ).toBeInTheDocument();
  });
});
