import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import WeatherRiskSection from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/WeatherRiskSection';
import { buildWeatherRiskSectionView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskView';
import type {
  AnomalyOutlookAvailable,
  WeatherRiskEntry
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildInfectionEvent,
  buildSeasonOnlyWeatherRiskEntry,
  buildWeatherRiskEntry
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const REMINDER =
  '«En temporada» quiere decir que el tiempo permite la enfermedad o plaga, y «condiciones de infección», que el tiempo cumple los criterios publicados durante los días seguidos necesarios. Ninguna de las dos quiere decir que tus cultivos la tengan.';
const APPROXIMATE_NOTE =
  'Las marcadas como «Aproximado» tienen la temporada o los criterios aproximados.';
const SOUTHERN_NOTE =
  'En tu hemisferio, además, la temporada se desplaza seis meses.';
const SEASON_ONLY_NOTE =
  'De las marcadas como «Solo temporada» no hay criterios publicados para sus condiciones de infección: solo se sabe si están en temporada.';
const EMPTY =
  'No hay enfermedades ni plagas con temporada de riesgo en el catálogo.';
const ALWAYS_IN_LEGEND = [
  'En temporada',
  'Fuera de temporada, o sin temperatura media conocida',
  'Hoy: los días anteriores son pasados; desde hoy, previsión'
];
const CRITERIA_IN_LEGEND = [
  'Cumple los criterios',
  'Sin datos del tiempo',
  'No disponible',
  'Condiciones de infección: días seguidos que cumplen los criterios'
];

const LEGEND_TITLE = 'Cómo leer los días';

function stubTouchPointer() {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }))
  );
}

function legendToggle(): HTMLElement {
  const heading = screen.getByRole('heading', { level: 4, name: LEGEND_TITLE });
  return within(heading).getByRole('button', { name: LEGEND_TITLE });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderSection(overrides: Partial<AnomalyOutlookAvailable> = {}) {
  const view = buildWeatherRiskSectionView(buildAnomalyOutlook(overrides));
  if (view === null) throw new Error('Expected available view');
  render(
    <MemoryRouter>
      <WeatherRiskSection view={view} />
    </MemoryRouter>
  );
  return screen.getByRole('region', { name: 'Riesgos por el clima' });
}

function renderRisks(weatherRisks: readonly WeatherRiskEntry[]) {
  return renderSection({ weatherRisks });
}

function legendTexts(): string[] {
  return screen
    .getAllByRole('listitem')
    .filter((item) => item.classList.contains('weather-risk-legend__item'))
    .map((item) => item.textContent ?? '');
}

describe('WeatherRiskSection - title and notes', () => {
  it('names the region after its level 3 heading', () => {
    renderRisks([buildWeatherRiskEntry()]);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Riesgos por el clima' })
    ).toBeInTheDocument();
  });

  it('always reminds what in season and infection conditions mean', () => {
    const section = renderRisks([buildWeatherRiskEntry()]);

    expect(section).toHaveTextContent(REMINDER);
  });

  it('explains the approximate entries only when some entry is approximate', () => {
    const section = renderRisks([buildWeatherRiskEntry({ approximate: true })]);

    expect(section).toHaveTextContent(APPROXIMATE_NOTE);
    expect(section).not.toHaveTextContent(SOUTHERN_NOTE);
  });

  it('says nothing about approximate entries when none is', () => {
    const section = renderRisks([buildWeatherRiskEntry()]);

    expect(section).not.toHaveTextContent(APPROXIMATE_NOTE);
  });

  it('adds the six-month shift in the southern hemisphere', () => {
    const section = renderSection({
      hemisphere: 'south',
      weatherRisks: [buildWeatherRiskEntry({ approximate: true })]
    });

    expect(section).toHaveTextContent(`${APPROXIMATE_NOTE} ${SOUTHERN_NOTE}`);
  });

  it('explains the season-only entries only when some entry has no criteria', () => {
    const withSeasonOnly = renderRisks([buildSeasonOnlyWeatherRiskEntry()]);

    expect(withSeasonOnly).toHaveTextContent(SEASON_ONLY_NOTE);
  });

  it('says nothing about season-only entries when every entry has criteria', () => {
    const section = renderRisks([buildWeatherRiskEntry()]);

    expect(section).not.toHaveTextContent(SEASON_ONLY_NOTE);
  });
});

describe('WeatherRiskSection - empty', () => {
  it('shows only the empty text without legend or list', () => {
    const section = renderRisks([]);

    expect(section).toHaveTextContent(EMPTY);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: LEGEND_TITLE })
    ).not.toBeInTheDocument();
  });
});

describe('WeatherRiskSection - legend', () => {
  it('titles the legend before the list', () => {
    renderRisks([buildWeatherRiskEntry()]);

    const legend = screen.getByRole('heading', {
      level: 4,
      name: LEGEND_TITLE
    });
    const list = screen.getByRole('list', {
      name: 'Enfermedades y plagas que vigilar'
    });
    expect(
      legend.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('shows the criteria and infection marks when some entry has criteria', () => {
    renderRisks([buildWeatherRiskEntry(), buildSeasonOnlyWeatherRiskEntry()]);

    expect(legendTexts()).toEqual([
      ALWAYS_IN_LEGEND[0],
      ALWAYS_IN_LEGEND[1],
      ...CRITERIA_IN_LEGEND,
      ALWAYS_IN_LEGEND[2]
    ]);
  });

  it('shows only the season and today marks when no entry has criteria', () => {
    renderRisks([buildSeasonOnlyWeatherRiskEntry()]);

    expect(legendTexts()).toEqual(ALWAYS_IN_LEGEND);
  });

  it('starts open with a precise pointer', () => {
    renderRisks([buildWeatherRiskEntry()]);

    expect(legendToggle()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(ALWAYS_IN_LEGEND[0])).toBeVisible();
  });

  it('starts folded with a touch pointer', () => {
    stubTouchPointer();
    renderRisks([buildWeatherRiskEntry()]);
    const toggle = legendToggle();

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(ALWAYS_IN_LEGEND[0])).not.toBeVisible();
  });

  it('opens with the keyboard when started folded with a touch pointer', async () => {
    const user = userEvent.setup();
    stubTouchPointer();
    renderRisks([buildWeatherRiskEntry()]);
    const toggle = legendToggle();

    toggle.focus();
    await user.keyboard('{Enter}');

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(ALWAYS_IN_LEGEND[0])).toBeVisible();
  });
});

describe('WeatherRiskSection - active infection events and anomaly risk cards', () => {
  it.each([
    [
      'underWay',
      'now',
      'septoriosis-del-apio',
      'Septoriosis del apio',
      'En curso'
    ],
    [
      'expected',
      'soon',
      'mildiu-de-la-vid',
      'Mildiu de la vid',
      'Previstas según la previsión del tiempo'
    ]
  ] as const)(
    'renders infection event banner for timing %s with badge %s',
    (timing, attention, slug, name, expectedBadge) => {
      const entry = buildWeatherRiskEntry({
        slug,
        name,
        category: 'disease',
        attention,
        infectionEvents: [
          buildInfectionEvent({
            timing,
            firstDay: '2026-12-05',
            requirementMetOn: '2026-12-06',
            lastDay: '2026-12-08'
          })
        ]
      });

      renderRisks([entry]);

      expect(screen.getByText(name)).toBeInTheDocument();
      expect(
        screen.getByRole('heading', {
          level: 5,
          name: 'Condiciones de infección: inspecciona o protege'
        })
      ).toBeInTheDocument();
      expect(screen.getByText(expectedBadge)).toBeInTheDocument();
    }
  );
});
