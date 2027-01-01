import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useParams } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/anomalyOutlook';
import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getAnomalyOutlook,
  getLocationForEdit,
  getLocationLayout
} from '../../../../src/services/locations.service';
import { getWeatherForecast } from '../../../../src/services/weather.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import type { RemedyPurpose } from '../../../../src/types/Anomaly/Anomaly';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildAnomalyOutlook,
  buildEmergenceFlight,
  buildEmergenceWindow,
  buildInfectionEvent,
  buildOutlookCrop,
  buildOutlookRemedy,
  buildSeasonOnlyWeatherRiskEntry,
  buildThresholdForecast,
  buildThresholdNoDate,
  buildThresholdReached,
  buildThresholdTypicalRange,
  buildThresholdTypicalRangeOpen,
  buildUnavailableAnomalyOutlook,
  buildWeatherRiskDays,
  buildWeatherRiskEntry,
  unknownValue
} from '../../../fixtures/locations/buildAnomalyOutlook';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildLocationLayout } from '../../../fixtures/locations/buildLocationLayout';
import { buildWeatherForecast } from '../../../fixtures/weather/buildWeather';
import { findForbiddenOutlookWording } from '../../../test-utils/outlookVocabulary';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getAnomalyOutlook: vi.fn(),
  getLocationLayout: vi.fn(),
  getLocationForEdit: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(async (id: string) => ({
    bed: buildBed({ id }),
    etag: '"1"'
  })),
  getBedList: vi.fn().mockResolvedValue([]),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(new Map())
}));

vi.mock('../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn(),
  getWeatherHistory: vi.fn()
}));

const mockedGetAnomalyOutlook = vi.mocked(getAnomalyOutlook);

const START = new Date('2026-12-06T10:00:00Z');
const TEN_MINUTES = 10 * 60 * 1000;
const LOADER_TEXT =
  'Calculando la perspectiva de tu zona. La primera consulta puede tardar unos segundos.';

function RouteProbe({ page }: { readonly page: string }) {
  const { slug } = useParams();
  return <p>{`${page}:${slug ?? ''}`}</p>;
}

function renderLocation() {
  return renderWithProviders(
    <Routes>
      <Route path="/locations/:id/layout" element={<LocationLayoutPage />} />
      <Route path="/locations" element={<RouteProbe page="locations" />} />
      <Route path="/anomalies/:slug" element={<RouteProbe page="anomaly" />} />
      <Route
        path="/garden-inputs/:slug"
        element={<RouteProbe page="garden-input" />}
      />
    </Routes>,
    {
      route: '/locations/loc-1/layout?scope=all',
      initialToken: VALID_TEST_TOKEN
    }
  );
}

async function openTab(name: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('tab', { name }));
  return user;
}

async function loadOutlookAt(time: number) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(time);
  renderLocation();
  const user = await openTab('Plagas y enfermedades');
  await screen.findByRole('article', { name: 'Pulgón verde' });
  return user;
}

async function reopenOutlookAt(
  user: Awaited<ReturnType<typeof openTab>>,
  time: number
) {
  await user.click(screen.getByRole('tab', { name: 'Clima' }));
  vi.setSystemTime(time);
  await user.click(screen.getByRole('tab', { name: 'Plagas y enfermedades' }));
}

function outlookPanel(): HTMLElement {
  return screen.getByRole('tabpanel', { name: 'Plagas y enfermedades' });
}

function fullOutlook(hemisphere: 'north' | 'south' = 'north') {
  return buildAnomalyOutlook({
    hemisphere,
    emergenceWindows: [
      buildEmergenceWindow({
        slug: 'pulgon-verde',
        name: 'Pulgón verde',
        attention: 'now',
        approximate: hemisphere === 'south',
        remedies: [
          buildOutlookRemedy({ slug: 'jabon-potasico', name: 'Jabón potásico' })
        ]
      }),
      buildEmergenceWindow({
        slug: 'mosca-blanca',
        name: 'Mosca blanca',
        attention: 'soon',
        flights: [
          buildEmergenceFlight({
            state: 'expected',
            thresholds: [buildThresholdForecast(), buildThresholdTypicalRange()]
          })
        ],
        remedies: []
      }),
      buildEmergenceWindow({
        slug: 'trips',
        name: 'Trips',
        attention: 'watch',
        flights: [
          buildEmergenceFlight({
            state: 'expected',
            thresholds: [
              buildThresholdTypicalRangeOpen(),
              buildThresholdNoDate('typicalTemperaturesUnavailable')
            ]
          })
        ],
        remedies: []
      }),
      buildEmergenceWindow({
        slug: 'acaro',
        name: 'Ácaro',
        attention: 'none',
        remedies: []
      })
    ]
  });
}

function mildewWithEveryEventTiming() {
  return buildWeatherRiskEntry({
    attention: 'now',
    days: buildWeatherRiskDays({
      day: { infection: 'notMet' },
      byDate: {
        '2026-12-01': { infection: 'met' },
        '2026-12-02': { infection: 'met' },
        '2026-12-05': { infection: 'met' },
        '2026-12-06': { infection: 'met' },
        '2026-12-10': { infection: 'met' }
      }
    }),
    infectionEvents: [
      buildInfectionEvent({
        firstDay: '2026-12-01',
        requirementMetOn: '2026-12-02',
        lastDay: '2026-12-02',
        timing: 'ended'
      }),
      buildInfectionEvent({
        firstDay: '2026-12-05',
        requirementMetOn: '2026-12-06',
        lastDay: '2026-12-06',
        timing: 'underWay'
      }),
      buildInfectionEvent({
        firstDay: '2026-12-10',
        requirementMetOn: '2026-12-10',
        lastDay: '2026-12-10',
        timing: 'expected'
      })
    ],
    remedies: [buildOutlookRemedy({ slug: 'cobre', name: 'Cobre' })]
  });
}

function outlookWithRisks() {
  return buildAnomalyOutlook({
    emergenceWindows: [buildEmergenceWindow({ attention: 'none' })],
    weatherRisks: [
      mildewWithEveryEventTiming(),
      buildSeasonOnlyWeatherRiskEntry()
    ]
  });
}

async function openOutlookWithRisks() {
  mockedGetAnomalyOutlook.mockResolvedValue(outlookWithRisks());
  renderLocation();
  const user = await openTab('Plagas y enfermedades');
  await screen.findByRole('article', { name: 'Mildiu de la vid' });
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getLocationLayout).mockResolvedValue({
    layout: buildLocationLayout(),
    etag: '"1"'
  });
  vi.mocked(getLocationForEdit).mockResolvedValue({
    location: buildLocation({ id: 'loc-1' }),
    etag: '"1"'
  });
  vi.mocked(getWeatherForecast).mockResolvedValue(buildWeatherForecast());
  mockedGetAnomalyOutlook.mockResolvedValue(fullOutlook());
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Location pests and diseases tab - loading', () => {
  it('requests nothing while Plano is active', async () => {
    renderLocation();

    await screen.findByRole('tab', { name: 'Plano' });

    expect(screen.getByRole('button', { name: 'Añadir' })).toBeInTheDocument();
    expect(mockedGetAnomalyOutlook).not.toHaveBeenCalled();
  });

  it('shows the loader while the first request is pending', async () => {
    mockedGetAnomalyOutlook.mockReturnValue(new Promise(() => {}));
    renderLocation();

    await openTab('Plagas y enfermedades');

    expect(screen.getByText(LOADER_TEXT)).toBeInTheDocument();
  });

  it('loads the outlook of the location once when the tab opens', async () => {
    renderLocation();

    await openTab('Plagas y enfermedades');

    expect(
      await screen.findByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(1);
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledWith('loc-1');
  });

  it('hides the add action on the pests tab', async () => {
    renderLocation();

    await openTab('Plagas y enfermedades');

    expect(
      screen.queryByRole('button', { name: 'Añadir' })
    ).not.toBeInTheDocument();
  });

  it('shows the error and retries the request', async () => {
    mockedGetAnomalyOutlook
      .mockRejectedValueOnce(new ApiError('Server error', 500))
      .mockResolvedValueOnce(fullOutlook());
    renderLocation();
    const user = await openTab('Plagas y enfermedades');

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(2);
  });

  it('reuses the outlook when the tab is reopened within ten minutes', async () => {
    const user = await loadOutlookAt(START.getTime());

    await reopenOutlookAt(user, START.getTime() + TEN_MINUTES - 1000);

    expect(screen.getByRole('article', { name: 'Pulgón verde' })).toBeVisible();
    expect(screen.queryByText(LOADER_TEXT)).not.toBeInTheDocument();
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(1);
  });

  it('refreshes the outlook in the background when the tab is reopened after ten minutes', async () => {
    const user = await loadOutlookAt(START.getTime());

    await reopenOutlookAt(user, START.getTime() + TEN_MINUTES + 1000);

    expect(screen.getByRole('article', { name: 'Pulgón verde' })).toBeVisible();
    expect(screen.queryByText(LOADER_TEXT)).not.toBeInTheDocument();
    await waitFor(() =>
      expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(2)
    );
  });
});

describe('Location pests and diseases tab - available outlook', () => {
  it('shows the header with the data date and the orientative notice', async () => {
    renderLocation();
    await openTab('Plagas y enfermedades');
    await screen.findByRole('article', { name: 'Pulgón verde' });

    const panel = outlookPanel();
    expect(panel).toHaveTextContent('Datos del 6 de diciembre');
    expect(panel).toHaveTextContent(
      'Orientativo: las fechas indican cuándo empezar a vigilar, no cuándo aparecerá la plaga.'
    );
    expect(panel).not.toHaveTextContent(
      'En tu hemisferio las fechas son aproximadas.'
    );
    expect(findForbiddenOutlookWording(panel.textContent ?? '')).toEqual([]);
    expect(panel.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('warns that dates are approximate in the southern hemisphere', async () => {
    mockedGetAnomalyOutlook.mockResolvedValue(fullOutlook('south'));
    renderLocation();
    await openTab('Plagas y enfermedades');
    await screen.findByRole('article', { name: 'Pulgón verde' });

    expect(outlookPanel()).toHaveTextContent(
      'En tu hemisferio las fechas son aproximadas.'
    );
  });

  it('navigates to the pest page from its name', async () => {
    renderLocation();
    const user = await openTab('Plagas y enfermedades');

    await user.click(await screen.findByRole('link', { name: 'Pulgón verde' }));

    expect(await screen.findByText('anomaly:pulgon-verde')).toBeInTheDocument();
  });

  it('navigates to the garden input page from a remedy', async () => {
    renderLocation();
    const user = await openTab('Plagas y enfermedades');

    await user.click(
      await screen.findByRole('link', { name: 'Jabón potásico' })
    );

    expect(
      await screen.findByText('garden-input:jabon-potasico')
    ).toBeInTheDocument();
  });

  it('keeps the quiet group expanded after switching tabs', async () => {
    renderLocation();
    const user = await openTab('Plagas y enfermedades');
    const toggle = await screen.findByRole('button', {
      name: 'Sin atención por ahora (1)'
    });
    await user.click(toggle);

    await user.click(screen.getByRole('tab', { name: 'Clima' }));
    await user.click(
      screen.getByRole('tab', { name: 'Plagas y enfermedades' })
    );

    expect(
      screen.getByRole('button', { name: 'Sin atención por ahora (1)' })
    ).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('article', { name: 'Ácaro' })).toBeVisible();
  });
});

describe('Location pests and diseases tab - weather risks', () => {
  it('shows the weather risks after the emergence section with a single request', async () => {
    await openOutlookWithRisks();

    const emergence = screen.getByRole('heading', {
      level: 3,
      name: 'Plagas que empiezan a aparecer'
    });
    const weatherRisks = screen.getByRole('heading', {
      level: 3,
      name: 'Riesgos por el clima'
    });
    expect(
      emergence.compareDocumentPosition(weatherRisks) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      screen.getByRole('article', { name: 'Mildiu de la vid' })
    ).toBeInTheDocument();
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(1);
    expect(
      findForbiddenOutlookWording(outlookPanel().textContent ?? '')
    ).toEqual([]);
  });

  it('explains every infection event without forbidden wording', async () => {
    const user = await openOutlookWithRisks();
    await user.click(
      screen.getByRole('button', {
        name: 'Condiciones de infección ya terminadas (1)'
      })
    );

    const mildew = screen.getByRole('article', { name: 'Mildiu de la vid' });
    expect(mildew).toHaveTextContent(
      'En cursoDesde el 5 de diciembre; días seguidos necesarios el 6 de diciembre (hoy); hasta el 6 de diciembre.'
    );
    expect(mildew).toHaveTextContent(
      'Previstas según la previsión del tiempoDesde el 10 de diciembre, ya con los días seguidos necesarios (dentro de 4 días); hasta el 10 de diciembre.'
    );
    expect(mildew).toHaveTextContent(
      'Terminaron el 2 de diciembreDesde el 1 de diciembre; días seguidos necesarios el 2 de diciembre (hace 4 días); hasta el 2 de diciembre.'
    );
    expect(
      findForbiddenOutlookWording(outlookPanel().textContent ?? '')
    ).toEqual([]);
  });

  it('navigates to the anomaly page from the name of a weather risk', async () => {
    const user = await openOutlookWithRisks();

    await user.click(screen.getByRole('link', { name: 'Mildiu de la vid' }));

    expect(
      await screen.findByText('anomaly:mildiu-de-la-vid')
    ).toBeInTheDocument();
  });

  it('navigates to the garden input page from a weather risk remedy', async () => {
    const user = await openOutlookWithRisks();

    await user.click(screen.getByRole('link', { name: 'Cobre' }));

    expect(await screen.findByText('garden-input:cobre')).toBeInTheDocument();
  });
});

describe('Location pests and diseases tab - unavailable and unknown values', () => {
  it('reaches the locations page in one step without site coordinates', async () => {
    mockedGetAnomalyOutlook.mockResolvedValue(buildUnavailableAnomalyOutlook());
    renderLocation();
    const user = await openTab('Plagas y enfermedades');

    await user.click(
      await screen.findByRole('link', { name: 'Ir a ubicaciones' })
    );

    expect(await screen.findByText('locations:')).toBeInTheDocument();
  });

  it('renders every window and marks unknown values as not available', async () => {
    mockedGetAnomalyOutlook.mockResolvedValue(
      buildAnomalyOutlook({
        hemisphere: unknownValue('east'),
        emergenceWindows: [
          buildEmergenceWindow({
            slug: 'rara',
            name: 'Rara',
            attention: unknownValue('later'),
            flights: [
              buildEmergenceFlight({
                state: unknownValue('paused'),
                thresholds: [
                  buildThresholdReached({ point: unknownValue('late') }),
                  buildThresholdReached({ state: unknownValue('skipped') }),
                  {
                    ...buildThresholdForecast(),
                    projection: {
                      kind: unknownValue<'forecast'>('model'),
                      expectedAt: '2026-12-11'
                    }
                  },
                  buildThresholdNoDate(unknownValue('stationOffline'))
                ]
              })
            ],
            remedies: [
              buildOutlookRemedy({
                purposes: [unknownValue<RemedyPurpose>('monitoring')]
              })
            ]
          }),
          buildEmergenceWindow({ slug: 'normal', name: 'Normal' })
        ]
      })
    );
    renderLocation();
    await openTab('Plagas y enfermedades');

    const odd = await screen.findByRole('article', { name: 'Rara' });
    expect(screen.getByRole('article', { name: 'Normal' })).toBeInTheDocument();
    expect(odd).toHaveTextContent('Atención: No disponible');
    expect(odd).toHaveTextContent('Primer vueloEstado no disponible');
    expect(odd).toHaveTextContent('Momento no disponible');
    expect(odd).toHaveTextContent('Empieza a vigilar: no disponible');
    expect(odd).toHaveTextContent('Momento de más presencia: no disponible');
    expect(odd).toHaveTextContent('Deja de aparecer: sin fecha: no disponible');
    expect(odd).toHaveTextContent('Jabón potásicono disponible');
    expect(outlookPanel()).not.toHaveTextContent(
      'En tu hemisferio las fechas son aproximadas.'
    );
  });
});

describe('Location pests and diseases tab - unknown weather risk values', () => {
  it('renders a weather risk with unknown values as not available without errors', async () => {
    const consoleError = vi.spyOn(console, 'error');
    const consoleWarn = vi.spyOn(console, 'warn');
    mockedGetAnomalyOutlook.mockResolvedValue(
      buildAnomalyOutlook({
        weatherRisks: [
          buildWeatherRiskEntry({
            slug: 'rara',
            name: 'Rara',
            category: unknownValue('virus'),
            attention: unknownValue('later'),
            days: buildWeatherRiskDays({
              day: { infection: 'notMet' },
              byDate: { '2026-12-06': { infection: unknownValue('partial') } }
            }),
            infectionEvents: [
              buildInfectionEvent({ timing: unknownValue('paused') })
            ],
            remedies: [
              buildOutlookRemedy({
                purposes: [unknownValue<RemedyPurpose>('monitoring')]
              })
            ]
          })
        ]
      })
    );
    renderLocation();
    await openTab('Plagas y enfermedades');

    const odd = await screen.findByRole('article', { name: 'Rara' });
    expect(odd).toHaveTextContent('Atención: No disponible');
    expect(odd).toHaveTextContent(
      '6 de diciembre, hoy: en temporada, estado de los criterios no disponible'
    );
    expect(odd).toHaveTextContent('Momento no disponible');
    expect(odd).toHaveTextContent('Jabón potásicono disponible');
    expect(odd).not.toHaveTextContent('Enfermedad');
    expect(odd).not.toHaveTextContent('Plaga');
    expect(consoleError).not.toHaveBeenCalled();
    expect(consoleWarn).not.toHaveBeenCalled();
  });
});

const TOMATO_BED_ID = '22222222-2222-4222-8222-222222222221';

const CROPS_OUTLOOK = buildAnomalyOutlook({
  emergenceWindows: [
    buildEmergenceWindow({
      slug: 'pulgon-verde',
      name: 'Pulgón verde',
      affectedCrops: [
        buildOutlookCrop({
          plantInstanceId: 'inst-1',
          bedId: TOMATO_BED_ID,
          plantSlug: 'tomate'
        })
      ]
    }),
    buildEmergenceWindow({
      slug: 'mosca-blanca',
      name: 'Mosca blanca',
      affectedCrops: []
    })
  ],
  cropsWithoutAnomalyList: [
    buildOutlookCrop({
      plantInstanceId: 'inst-2',
      bedId: TOMATO_BED_ID,
      plantSlug: 'rucola'
    })
  ]
});

async function openCropsOutlook() {
  mockedGetAnomalyOutlook.mockResolvedValue(CROPS_OUTLOOK);
  renderLocation();
  const user = await openTab('Plagas y enfermedades');
  await screen.findByRole('article', { name: 'Pulgón verde' });
  return user;
}

describe('Location pests and diseases tab - scope selector and affected crops (US1)', () => {
  it.each([
    ['Pulgón verde', true],
    ['Mosca blanca', false]
  ])('after choosing Mis cultivos lists %s: %s', async (name, listed) => {
    const user = await openCropsOutlook();

    await user.click(screen.getByRole('button', { name: 'Mis cultivos' }));

    await waitFor(() =>
      expect(screen.queryByRole('article', { name }) !== null).toBe(listed)
    );
  });

  it('names the threatened crops after the layout bed that holds them', async () => {
    await openCropsOutlook();

    expect(
      within(
        screen.getByRole('list', { name: 'Cultivos amenazados' })
      ).getByText('Bancal Tomates 1')
    ).toBeVisible();
  });
});

describe('Location pests and diseases tab - uncatalogued crops (US2)', () => {
  it.each(['Toda la zona', 'Mis cultivos'])(
    'shows the crops without information in %s',
    async (scope) => {
      const user = await openCropsOutlook();

      await user.click(screen.getByRole('button', { name: scope }));

      expect(
        await screen.findByRole('heading', {
          level: 3,
          name: 'Sin información todavía'
        })
      ).toBeVisible();
    }
  );

  it('omits Sin información todavía section when cropsWithoutAnomalyList is empty', async () => {
    mockedGetAnomalyOutlook.mockResolvedValue(
      buildAnomalyOutlook({
        cropsWithoutAnomalyList: []
      })
    );

    renderLocation();
    await openTab('Plagas y enfermedades');

    expect(
      await screen.findByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        level: 3,
        name: 'Sin información todavía'
      })
    ).not.toBeInTheDocument();
  });
});

function pointerMediaQuery(query: string, finePointer: boolean) {
  return {
    matches: finePointer && query === '(pointer: fine)',
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  };
}

async function openBedOutlookFromLayout(finePointer: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) =>
    pointerMediaQuery(query, finePointer)
  );
  mockedGetAnomalyOutlook.mockResolvedValue(
    buildAnomalyOutlook({
      emergenceWindows: [
        buildEmergenceWindow({
          slug: 'pulgon-verde',
          name: 'Pulgón verde',
          affectedCrops: [
            buildOutlookCrop({
              plantInstanceId: 'inst-1',
              bedId: TOMATO_BED_ID,
              plantSlug: 'tomate'
            })
          ]
        })
      ]
    })
  );
  renderLocation();
  const user = userEvent.setup();
  const bed = await screen.findByRole('button', {
    name: /^Bancal Bancal Tomates 1,/
  });
  fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
  if (finePointer) {
    await user.click(
      await screen.findByRole('button', {
        name: 'Acciones del bancal Bancal Tomates 1'
      })
    );
  }
  await user.click(
    await screen.findByRole(finePointer ? 'menuitem' : 'button', {
      name: 'Ver plagas y enfermedades de este bancal'
    })
  );
  await screen.findByRole('heading', { name: 'Pulgón verde' });
}

describe('Location pests and diseases tab - contextual action (US4)', () => {
  it.each([
    ['desktop', true],
    ['mobile', false]
  ] as const)(
    'preselects the bed in the outlook filter from the %s layout actions',
    async (_device, finePointer) => {
      await openBedOutlookFromLayout(finePointer);

      expect(screen.getByRole('combobox', { name: 'Bancal' })).toHaveValue(
        TOMATO_BED_ID
      );
    }
  );

  it.each([
    ['desktop', true],
    ['mobile', false]
  ] as const)(
    'activates the my crops scope from the %s layout actions',
    async (_device, finePointer) => {
      await openBedOutlookFromLayout(finePointer);

      expect(
        screen.getByRole('button', { name: 'Mis cultivos' })
      ).toHaveAttribute('aria-pressed', 'true');
    }
  );
});
