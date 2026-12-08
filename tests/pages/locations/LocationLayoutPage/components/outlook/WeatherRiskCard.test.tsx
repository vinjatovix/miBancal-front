import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import { NO_CROP_CONTEXT } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/threatenedCropsView';
import WeatherRiskCard from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/WeatherRiskCard';
import type { WeatherRiskEntryView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskView';
import type { RemedyPurpose } from '../../../../../../src/types/Anomaly/Anomaly';
import {
  buildOutlookCrop,
  buildOutlookRemedy,
  buildSeasonOnlyWeatherRiskEntryView,
  buildWeatherRiskDay,
  buildWeatherRiskDays,
  buildWeatherRiskEntryView,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const AS_OF = '2026-12-06';
const NO_STRIP = 'No hay datos del tiempo de estos días.';
const NO_FORECAST = 'No hay datos del tiempo para los próximos días.';

function renderCard(entry: WeatherRiskEntryView) {
  render(
    <MemoryRouter>
      <ul>
        <WeatherRiskCard entry={entry} asOf={AS_OF} />
      </ul>
    </MemoryRouter>
  );
  return screen.getByRole('article', { name: entry.name });
}

describe('WeatherRiskCard - header', () => {
  it('links its name to the anomaly page', () => {
    renderCard(buildWeatherRiskEntryView());

    const heading = screen.getByRole('heading', {
      level: 4,
      name: 'Mildiu de la vid'
    });
    expect(within(heading).getByRole('link')).toHaveAttribute(
      'href',
      '/anomalies/mildiu-de-la-vid'
    );
  });

  it.each([
    ['disease', 'Enfermedad'],
    ['pest', 'Plaga']
  ] as const)('shows the %s category', (category, label) => {
    const card = renderCard(buildWeatherRiskEntryView({ category }));

    expect(card).toHaveTextContent(label);
  });

  it('shows no category when it is unknown', () => {
    const card = renderCard(
      buildWeatherRiskEntryView({ category: unknownValue('virus') })
    );

    expect(card).not.toHaveTextContent('Enfermedad');
    expect(card).not.toHaveTextContent('Plaga');
  });

  it('shows the scientific name when there is one', () => {
    renderCard(buildWeatherRiskEntryView());

    expect(screen.getByText('Plasmopara viticola')).toBeInTheDocument();
  });

  it('shows no scientific name when there is none', () => {
    const card = renderCard(buildSeasonOnlyWeatherRiskEntryView());

    expect(card).not.toHaveTextContent('Plasmopara viticola');
  });

  it('shows the category and the scientific name in the same line', () => {
    renderCard(buildWeatherRiskEntryView());

    const category = screen.getByText('Enfermedad');
    expect(category.parentElement).toBe(
      screen.getByText('Plasmopara viticola').parentElement
    );
  });

  it('leaves no empty line without category or scientific name', () => {
    const card = renderCard(
      buildSeasonOnlyWeatherRiskEntryView({ category: unknownValue('virus') })
    );

    expect(
      Array.from(card.querySelectorAll('p')).filter(
        (paragraph) => paragraph.textContent === ''
      )
    ).toEqual([]);
  });

  it.each([
    ['now', 'Atención: Ahora'],
    ['watch', 'Atención: Vigilar'],
    ['none', 'Atención: Nada por ahora'],
    [unknownValue('later'), 'Atención: No disponible']
  ] as const)('shows the %s attention', (attention, text) => {
    const card = renderCard(buildWeatherRiskEntryView({ attention }));

    expect(card).toHaveTextContent(text);
  });

  it('marks an approximate entry as approximate', () => {
    const card = renderCard(buildWeatherRiskEntryView({ approximate: true }));

    expect(card).toHaveTextContent('Aproximado');
  });

  it('does not mark an exact entry as approximate', () => {
    const card = renderCard(buildWeatherRiskEntryView({ approximate: false }));

    expect(card).not.toHaveTextContent('Aproximado');
  });

  it('marks an entry without criteria as season only', () => {
    const card = renderCard(buildSeasonOnlyWeatherRiskEntryView());

    expect(card).toHaveTextContent('Solo temporada');
  });

  it('does not mark an entry with criteria as season only', () => {
    const card = renderCard(buildWeatherRiskEntryView());

    expect(card).not.toHaveTextContent('Solo temporada');
  });
});

describe('WeatherRiskCard - season mark', () => {
  it.each([
    [
      'current',
      buildWeatherRiskDays({ day: { infection: 'notMet' } }),
      'En temporada: inspecciona'
    ],
    [
      'past only',
      buildWeatherRiskDays({
        day: { inSeason: false, infection: 'notMet' },
        byDate: { '2026-12-01': { inSeason: true } }
      }),
      'Estuvo en temporada estos días: inspecciona'
    ],
    [
      'none',
      buildWeatherRiskDays({ day: { inSeason: false, infection: 'notMet' } }),
      'Ninguno de los días mostrados está en temporada'
    ]
  ])('shows the %s season mark', (_label, days, text) => {
    const card = renderCard(buildWeatherRiskEntryView({ days }));

    expect(card).toHaveTextContent(text);
  });

  it('shows no season mark without days', () => {
    const card = renderCard(buildWeatherRiskEntryView({ days: [] }));

    expect(card).not.toHaveTextContent(/temporada: inspecciona/);
    expect(card).not.toHaveTextContent('Ninguno de los días mostrados');
  });
});

describe('WeatherRiskCard - infection conditions', () => {
  it('shows the infection conditions of an entry with criteria', () => {
    renderCard(buildWeatherRiskEntryView());

    expect(
      screen.getByRole('heading', {
        level: 5,
        name: 'Condiciones de infección: inspecciona o protege'
      })
    ).toBeInTheDocument();
  });

  it('says nothing about infection conditions without criteria', () => {
    const card = renderCard(buildSeasonOnlyWeatherRiskEntryView());

    expect(
      screen.queryByRole('heading', {
        name: 'Condiciones de infección: inspecciona o protege'
      })
    ).not.toBeInTheDocument();
    expect(card).not.toHaveTextContent('No hay condiciones de infección');
  });
});

describe('WeatherRiskCard - strip', () => {
  it('contains the list of days when there is a strip', () => {
    const card = renderCard(buildWeatherRiskEntryView());

    expect(
      within(card).getByRole('list', {
        name: 'Días del 29 de noviembre al 21 de diciembre'
      })
    ).toBeInTheDocument();
  });

  it('contains no list of days without the reference day', () => {
    const card = renderCard(
      buildWeatherRiskEntryView({
        days: [buildWeatherRiskDay({ date: '2026-12-01', infection: 'notMet' })]
      })
    );

    expect(
      within(card).queryByRole('list', { name: /^Días del/ })
    ).not.toBeInTheDocument();
  });
});

describe('WeatherRiskCard - weather data notices', () => {
  it.each([
    [
      1,
      true,
      'Faltan datos del tiempo de 1 día: ese día podría estar en temporada o haber condiciones de infección que no se ven.'
    ],
    [
      4,
      true,
      'Faltan datos del tiempo de 4 días: en esos días podría estar en temporada o haber condiciones de infección que no se ven.'
    ],
    [
      1,
      false,
      'Faltan datos del tiempo de 1 día: ese día podría estar en temporada sin que se vea.'
    ],
    [
      4,
      false,
      'Faltan datos del tiempo de 4 días: en esos días podría estar en temporada sin que se vea.'
    ]
  ])(
    'warns about %i days without weather (criteria: %s)',
    (daysWithoutWeather, hasCriteria, text) => {
      const card = renderCard(
        hasCriteria
          ? buildWeatherRiskEntryView({ daysWithoutWeather })
          : buildSeasonOnlyWeatherRiskEntryView({ daysWithoutWeather })
      );

      expect(card).toHaveTextContent(text);
    }
  );

  it('warns when the coming days have no weather', () => {
    const card = renderCard(
      buildWeatherRiskEntryView({
        daysWithoutWeather: 16,
        days: [
          ...buildWeatherRiskDays({
            forecastDays: 0,
            day: { infection: 'notMet' }
          }),
          ...buildWeatherRiskDays({
            pastDays: 0,
            day: { infection: 'withoutWeather' }
          })
        ]
      })
    );

    expect(card).toHaveTextContent(NO_FORECAST);
  });

  it('does not warn about the coming days without criteria even when they have no weather', () => {
    const card = renderCard(
      buildSeasonOnlyWeatherRiskEntryView({ daysWithoutWeather: 16 })
    );

    expect(card).toHaveTextContent(
      'Faltan datos del tiempo de 16 días: en esos días podría estar en temporada sin que se vea.'
    );
    expect(card).not.toHaveTextContent(NO_FORECAST);
  });

  it.each([
    [
      'without the reference day',
      [buildWeatherRiskDay({ date: '2026-12-01' })]
    ],
    ['without days', []]
  ])('warns that there is no weather %s', (_label, days) => {
    const card = renderCard(buildSeasonOnlyWeatherRiskEntryView({ days }));

    expect(card).toHaveTextContent(NO_STRIP);
    expect(
      within(card).queryByRole('list', { name: /^Días del/ })
    ).not.toBeInTheDocument();
  });

  it('shows no notice with complete data', () => {
    const card = renderCard(buildWeatherRiskEntryView());

    expect(card).not.toHaveTextContent('Faltan datos del tiempo');
    expect(card).not.toHaveTextContent(NO_FORECAST);
    expect(card).not.toHaveTextContent(NO_STRIP);
  });

  it('shows no missing-weather notice when the forecast is shorter than usual', () => {
    const card = renderCard(
      buildWeatherRiskEntryView({
        days: buildWeatherRiskDays({
          forecastDays: 5,
          day: { infection: 'notMet' }
        })
      })
    );

    expect(card).not.toHaveTextContent('Faltan datos del tiempo');
    expect(card).not.toHaveTextContent(NO_FORECAST);
  });
});

describe('WeatherRiskCard - remedies', () => {
  it('lists the remedies in the received order with their purposes and links', () => {
    renderCard(
      buildWeatherRiskEntryView({
        remedies: [
          buildOutlookRemedy({
            slug: 'cobre',
            name: 'Cobre',
            purposes: ['preventive']
          }),
          buildOutlookRemedy({
            slug: 'azufre',
            name: 'Azufre',
            purposes: ['curative', unknownValue<RemedyPurpose>('systemic')]
          })
        ]
      })
    );

    expect(
      screen.getByRole('heading', { level: 5, name: 'Remedios' })
    ).toBeInTheDocument();
    const links = screen
      .getAllByRole('link')
      .filter((link) =>
        link.getAttribute('href')?.startsWith('/garden-inputs')
      );
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/garden-inputs/cobre',
      '/garden-inputs/azufre'
    ]);
    expect(screen.getByText('preventivo')).toBeInTheDocument();
    expect(screen.getByText('curativo y no disponible')).toBeInTheDocument();
  });

  it('says there are no remedies when the entry has none', () => {
    const card = renderCard(buildWeatherRiskEntryView({ remedies: [] }));

    expect(card).toHaveTextContent('No hay remedios enlazados en el catálogo.');
  });
});

describe('WeatherRiskCard - affected crops', () => {
  it('lists the crops it threatens under their bed', () => {
    render(
      <MemoryRouter>
        <ul>
          <WeatherRiskCard
            entry={buildWeatherRiskEntryView({
              affectedCrops: [buildOutlookCrop({ bedId: 'bed-1' })]
            })}
            asOf={AS_OF}
            cropContext={{
              ...NO_CROP_CONTEXT,
              bedsById: new Map([['bed-1', { name: 'Bancal Ensaladas' }]])
            }}
          />
        </ul>
      </MemoryRouter>
    );

    expect(
      within(
        screen.getByRole('list', { name: 'Cultivos amenazados' })
      ).getByText('Bancal Ensaladas')
    ).toBeVisible();
  });
});
