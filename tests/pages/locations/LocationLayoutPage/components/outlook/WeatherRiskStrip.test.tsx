import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import WeatherRiskStrip from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/WeatherRiskStrip';
import {
  buildWeatherRiskStrip,
  type WeatherRiskStripView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskStripView';
import type {
  InfectionEvent,
  WeatherRiskDay
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildInfectionEvent,
  buildWeatherRiskDays,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const AS_OF = '2026-12-06';
const LABEL = 'Días del 29 de noviembre al 21 de diciembre';

function stripOf(
  days: readonly WeatherRiskDay[],
  events: readonly InfectionEvent[] = []
): WeatherRiskStripView {
  const strip = buildWeatherRiskStrip(days, events, AS_OF);
  if (strip === null) throw new Error('Expected a strip');
  return strip;
}

function renderStrip(
  days: readonly WeatherRiskDay[] = buildWeatherRiskDays(),
  events: readonly InfectionEvent[] = []
) {
  return render(
    <>
      <button type="button">Antes</button>
      <WeatherRiskStrip strip={stripOf(days, events)} asOf={AS_OF} />
      <button type="button">Después</button>
    </>
  );
}

function dayItems(): HTMLElement[] {
  return within(screen.getByRole('list', { name: /^Días del/ })).getAllByRole(
    'listitem'
  );
}

function dayItem(text: string): HTMLElement {
  const item = dayItems().find((candidate) =>
    candidate.textContent?.includes(text)
  );
  if (!item) throw new Error(`Expected a day with ${text}`);
  return item;
}

describe('WeatherRiskStrip - list of days', () => {
  it('lists every received day in order', () => {
    renderStrip();

    const items = dayItems();
    expect(screen.getByRole('list', { name: LABEL })).toBeInTheDocument();
    expect(items).toHaveLength(23);
    expect(items[0]).toHaveTextContent('29 de noviembre, pasado');
    expect(items[22]).toHaveTextContent('21 de diciembre, previsión');
  });

  it('lists only the received days when the forecast is shorter', () => {
    renderStrip(buildWeatherRiskDays({ forecastDays: 4 }));

    expect(dayItems()).toHaveLength(11);
    expect(
      screen.getByRole('list', {
        name: 'Días del 29 de noviembre al 9 de diciembre'
      })
    ).toBeInTheDocument();
  });

  it('describes a past day, today and a forecast day', () => {
    renderStrip(
      buildWeatherRiskDays({
        day: { infection: 'notMet' },
        byDate: {
          '2026-12-05': { infection: 'met', inSeason: false },
          [AS_OF]: { infection: 'withoutWeather' },
          '2026-12-07': { infection: unknownValue('partial') }
        }
      })
    );

    expect(dayItem('5 de diciembre,')).toHaveTextContent(
      '5 de diciembre, pasado: fuera de temporada, cumple los criterios.'
    );
    expect(dayItem('6 de diciembre,')).toHaveTextContent(
      '6 de diciembre, hoy: en temporada, sin datos del tiempo.'
    );
    expect(dayItem('7 de diciembre,')).toHaveTextContent(
      '7 de diciembre, previsión: en temporada, estado de los criterios no disponible.'
    );
  });

  it('describes the days inside infection conditions', () => {
    renderStrip(buildWeatherRiskDays({ day: { infection: 'met' } }), [
      buildInfectionEvent()
    ]);

    expect(dayItem('6 de diciembre,')).toHaveTextContent(
      '6 de diciembre, hoy: en temporada, cumple los criterios, dentro de unas condiciones de infección.'
    );
  });
});

describe('WeatherRiskStrip - weeks', () => {
  it('heads the weeks with the weekdays from Monday, hidden from assistive technology', () => {
    const { container } = renderStrip();

    const weekdays = container.querySelector('.weather-risk-strip__weekdays');
    expect(weekdays).toHaveAttribute('aria-hidden', 'true');
    expect(
      Array.from(weekdays?.children ?? [], (weekday) => weekday.textContent)
    ).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D']);
  });

  it('places the first day under its weekday', () => {
    renderStrip();

    expect(
      screen
        .getByRole('list', { name: LABEL })
        .style.getPropertyValue('--weather-risk-first-weekday')
    ).toBe('7');
  });
});

describe('WeatherRiskStrip - visual marks', () => {
  it('marks the season, the criteria state and the timeframe of each day', () => {
    renderStrip(
      buildWeatherRiskDays({
        day: { infection: 'notMet' },
        byDate: {
          '2026-12-05': { infection: 'met', inSeason: false },
          [AS_OF]: { infection: 'withoutWeather' },
          '2026-12-07': { infection: unknownValue('partial') }
        }
      })
    );

    expect(dayItem('5 de diciembre,')).toHaveClass(
      'weather-risk-day--out-of-season',
      'weather-risk-day--met',
      'weather-risk-day--past'
    );
    expect(dayItem('6 de diciembre,')).toHaveClass(
      'weather-risk-day--in-season',
      'weather-risk-day--without-weather',
      'weather-risk-day--today'
    );
    expect(dayItem('7 de diciembre,')).toHaveClass(
      'weather-risk-day--unknown',
      'weather-risk-day--forecast'
    );
    expect(dayItem('8 de diciembre,').className).not.toMatch(
      /--met|--without-weather|--unknown/
    );
  });

  it('marks the position of each day in an event', () => {
    renderStrip(buildWeatherRiskDays({ day: { infection: 'met' } }), [
      buildInfectionEvent({
        firstDay: '2026-12-05',
        requirementMetOn: '2026-12-06',
        lastDay: '2026-12-07'
      }),
      buildInfectionEvent({
        firstDay: '2026-12-10',
        requirementMetOn: '2026-12-10',
        lastDay: '2026-12-10'
      })
    ]);

    expect(dayItem('5 de diciembre,')).toHaveClass(
      'weather-risk-day--event-start'
    );
    expect(dayItem('6 de diciembre,')).toHaveClass(
      'weather-risk-day--event-middle'
    );
    expect(dayItem('7 de diciembre,')).toHaveClass(
      'weather-risk-day--event-end'
    );
    expect(dayItem('10 de diciembre,')).toHaveClass(
      'weather-risk-day--event-single'
    );
  });

  it('leaves a met day outside every event without an event mark', () => {
    renderStrip(
      buildWeatherRiskDays({
        day: { infection: 'notMet' },
        byDate: { '2026-12-12': { infection: 'met' } }
      })
    );

    expect(dayItem('12 de diciembre,')).toHaveClass('weather-risk-day--met');
    expect(dayItem('12 de diciembre,').className).not.toMatch(/--event-/);
  });

  it('labels today and the first and last days', () => {
    const { container } = renderStrip();

    const todayMark = within(dayItem('6 de diciembre,')).getByText('Hoy');
    expect(todayMark).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByText('Hoy')).toHaveLength(1);
    const labels = container.querySelector('.weather-risk-strip__labels');
    expect(labels).toHaveAttribute('aria-hidden', 'true');
    expect(labels).toHaveTextContent('29 de noviembre21 de diciembre');
  });
});

describe('WeatherRiskStrip - focus', () => {
  it('skips keyboard focus across surrounding interactive elements', async () => {
    const user = userEvent.setup();
    renderStrip();

    await user.tab();
    await user.tab();

    expect(screen.getByRole('button', { name: 'Después' })).toHaveFocus();
  });

  it('contains no elements with tabindex or title attributes', () => {
    const { container } = renderStrip();

    expect(container.querySelector('[tabindex]')).toBeNull();
    expect(container.querySelector('[title]')).toBeNull();
  });
});
