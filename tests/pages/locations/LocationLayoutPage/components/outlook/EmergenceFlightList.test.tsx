import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import EmergenceFlightList from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/EmergenceFlightList';
import type { EmergenceFlightOutlook } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildEmergenceFlight,
  buildEmergenceWindowView,
  buildThresholdForecast,
  buildThresholdReached,
  buildThresholdTypicalRange,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const OVER_WITH_END = buildEmergenceFlight({
  generation: 1,
  state: 'over',
  thresholds: [
    buildThresholdReached({ point: 'start', reachedAt: '2026-03-16' }),
    buildThresholdReached({ point: 'end', reachedAt: '2026-05-11' })
  ]
});

const UNDERWAY = buildEmergenceFlight({
  generation: 2,
  state: 'underway',
  thresholds: [
    buildThresholdReached({ point: 'start', reachedAt: '2026-12-03' }),
    buildThresholdForecast({ point: 'end', expectedAt: '2026-12-11' })
  ]
});

function expectedFlight(generation: number): EmergenceFlightOutlook {
  return buildEmergenceFlight({
    generation,
    state: 'expected',
    thresholds: [
      buildThresholdTypicalRange({
        point: 'start',
        earliestAt: '2027-01-10',
        latestAt: '2027-01-24'
      }),
      buildThresholdTypicalRange({ point: 'end' })
    ]
  });
}

function renderFlights(flights: readonly EmergenceFlightOutlook[]) {
  return render(
    <EmergenceFlightList
      window={buildEmergenceWindowView({ flights })}
      asOf="2026-12-06"
    />
  );
}

function flightItem(title: string): HTMLElement {
  const item = screen
    .getAllByRole('listitem')
    .find((candidate) => candidate.textContent?.startsWith(title));
  if (!item) throw new Error(`Missing flight ${title}`);
  return item;
}

describe('EmergenceFlightList', () => {
  it('lists the flights of the pest in season order with their state', () => {
    renderFlights([expectedFlight(3), UNDERWAY, OVER_WITH_END]);

    const list = screen.getByRole('list', { name: 'Vuelos de Pulgón verde' });
    const titles = within(list)
      .getAllByRole('listitem')
      .filter((item) => item.parentElement === list)
      .map((item) => item.firstElementChild?.textContent);
    expect(titles).toEqual([
      'Primer vueloTerminado',
      'Segundo vueloEn curso',
      'Tercer vueloPor llegar'
    ]);
  });

  it('highlights the flight under way with every moment', () => {
    renderFlights([OVER_WITH_END, UNDERWAY, expectedFlight(3)]);

    const current = screen.getByRole('listitem', { current: true });
    expect(current).toBe(flightItem('Segundo vuelo'));
    const moments = within(current).getByRole('list', {
      name: 'Segundo vuelo'
    });
    expect(
      within(moments)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual([
      'Empieza a vigilar: alcanzado el 3 de diciembre (hace 3 días)',
      'Deja de aparecer: previsto el 11 de diciembre (dentro de 5 días)'
    ]);
  });

  it('highlights the next expected flight when none is under way', () => {
    renderFlights([OVER_WITH_END, expectedFlight(2), expectedFlight(3)]);

    expect(screen.getByRole('listitem', { current: true })).toBe(
      flightItem('Segundo vuelo')
    );
    expect(flightItem('Segundo vuelo')).toHaveTextContent('Deja de aparecer');
  });

  it('highlights no flight when every flight is over', () => {
    renderFlights([OVER_WITH_END]);

    expect(
      screen.queryByRole('listitem', { current: true })
    ).not.toBeInTheDocument();
  });

  it('sums up a finished flight with the day it ended, without how long ago', () => {
    renderFlights([OVER_WITH_END, UNDERWAY]);

    const finished = flightItem('Primer vuelo');
    expect(finished).toHaveTextContent(
      'Primer vueloTerminadoTerminó el 11 de mayo'
    );
    expect(finished).not.toHaveTextContent(/hace|Empieza a vigilar/);
  });

  it('sums up a finished flight without a reached end with the day it started', () => {
    renderFlights([
      buildEmergenceFlight({
        state: 'over',
        thresholds: [
          buildThresholdReached({ point: 'start', reachedAt: '2026-03-16' })
        ]
      }),
      UNDERWAY
    ]);

    expect(flightItem('Primer vuelo')).toHaveTextContent(
      'Primer vueloTerminadoEmpezó el 16 de marzo'
    );
  });

  it('shows only the state of a finished flight with no reached moment', () => {
    renderFlights([
      buildEmergenceFlight({
        state: 'over',
        thresholds: [buildThresholdTypicalRange({ point: 'start' })]
      })
    ]);

    expect(flightItem('Primer vuelo').textContent).toBe(
      'Primer vueloTerminado'
    );
  });

  it('shows only when a later expected flight starts', () => {
    renderFlights([UNDERWAY, expectedFlight(3)]);

    const later = flightItem('Tercer vuelo');
    expect(within(later).getAllByRole('listitem')).toHaveLength(1);
    expect(later).toHaveTextContent(
      'Empieza a vigilar: entre el 10 de enero de 2027 y el 24 de enero de 2027'
    );
    expect(later).not.toHaveTextContent('Deja de aparecer');
  });

  it('shows every moment of a flight in an unknown state', () => {
    renderFlights([
      buildEmergenceFlight({
        generation: 6,
        state: unknownValue('paused'),
        thresholds: [
          buildThresholdReached({ point: 'start' }),
          buildThresholdForecast({ point: 'end' })
        ]
      })
    ]);

    const item = flightItem('Vuelo 6');
    expect(item).toHaveTextContent('Vuelo 6Estado no disponible');
    expect(within(item).getAllByRole('listitem')).toHaveLength(2);
  });
});
