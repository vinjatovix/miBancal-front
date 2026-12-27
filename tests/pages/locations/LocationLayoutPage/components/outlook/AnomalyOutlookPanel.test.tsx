import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import AnomalyOutlookPanel, {
  type AnomalyOutlookPanelProps
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/AnomalyOutlookPanel';
import type { LocationBedInfo } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedsLookup';
import { ApiError } from '../../../../../../src/shared/errors/ApiError';
import type { AnomalyOutlook } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildEmergenceWindow,
  buildOutlookCrop,
  buildUnavailableAnomalyOutlook,
  buildWeatherRiskEntry,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

type OutlookQuery = AnomalyOutlookPanelProps['query'];

function queryResult(state: Partial<OutlookQuery> = {}): OutlookQuery {
  return {
    data: undefined,
    error: null,
    isError: false,
    isFetching: true,
    refetch: vi.fn(),
    ...state
  };
}

function renderPanel(
  query: OutlookQuery,
  initialRoute = '/locations/loc-1/layout?tab=plagas&scope=all',
  panelProps: Partial<AnomalyOutlookPanelProps> = {}
) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AnomalyOutlookPanel query={query} {...panelProps} />
    </MemoryRouter>
  );
}

const SERVER_ERROR = new ApiError('Server error', 500);
const EMERGENCE_TITLE = 'Plagas que empiezan a aparecer';
const WEATHER_RISKS_TITLE = 'Riesgos por el clima';

function sectionHeading(name: string): HTMLElement {
  return screen.getByRole('heading', { level: 3, name });
}

function queryWeatherRisksHeading(): HTMLElement | null {
  return screen.queryByRole('heading', { name: WEATHER_RISKS_TITLE });
}
const LOADER_TEXT =
  'Calculando la perspectiva de tu zona. La primera consulta puede tardar unos segundos.';

describe('AnomalyOutlookPanel - loading and errors', () => {
  it('shows the first-request loader while there is no data', () => {
    renderPanel(queryResult());

    expect(screen.getByText(LOADER_TEXT)).toBeInTheDocument();
  });

  it('shows the error instead of the loader when the first request fails', () => {
    renderPanel(
      queryResult({ isFetching: false, isError: true, error: SERVER_ERROR })
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText(LOADER_TEXT)).not.toBeInTheDocument();
  });

  it('refetches from the retry of the error shown without data', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    renderPanel(
      queryResult({
        isFetching: false,
        isError: true,
        error: SERVER_ERROR,
        refetch
      })
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows the loader instead of the error while a retry is in flight', () => {
    renderPanel(
      queryResult({ isFetching: true, isError: true, error: SERVER_ERROR })
    );

    expect(screen.getByText(LOADER_TEXT)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides the refresh error while the outlook is being refetched', () => {
    renderPanel(
      queryResult({
        data: buildAnomalyOutlook(),
        isFetching: true,
        isError: true,
        error: SERVER_ERROR
      })
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
  });

  it('keeps the content under the error when a background refresh fails', () => {
    renderPanel(
      queryResult({
        data: buildAnomalyOutlook(),
        isFetching: false,
        isError: true,
        error: SERVER_ERROR
      })
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reintentar' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Plagas y enfermedades en tu zona' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
  });
});

describe('AnomalyOutlookPanel - unavailable and empty', () => {
  it('guides to the locations page without site coordinates', () => {
    renderPanel(
      queryResult({ data: buildUnavailableAnomalyOutlook(), isFetching: false })
    );

    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('Fija la ubicación en el mapa');
    expect(note).toHaveTextContent(
      'Para calcular qué plagas vigilar necesitamos saber dónde está la ubicación.'
    );
    expect(
      screen.getByRole('link', { name: 'Ir a ubicaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it.each<[string, AnomalyOutlook]>([
    [
      'an unknown reason',
      buildUnavailableAnomalyOutlook({ reason: unknownValue('archived') })
    ],
    [
      'an unknown status',
      buildUnavailableAnomalyOutlook({ status: unknownValue('pending') })
    ]
  ])('shows the generic unavailable state for %s', (_label, data) => {
    renderPanel(queryResult({ data, isFetching: false }));

    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('Perspectiva no disponible');
    expect(note).toHaveTextContent(
      'La perspectiva de plagas no está disponible para esta ubicación.'
    );
    expect(
      screen.getByRole('link', { name: 'Ir a ubicaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it('explains that the catalog has no emergence model when there are no windows', () => {
    const { container } = renderPanel(
      queryResult({
        data: buildAnomalyOutlook({ emergenceWindows: [] }),
        isFetching: false
      })
    );

    expect(
      screen.getByText('No hay plagas con modelo de emergencia en el catálogo.')
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/sin riesgo/i);
  });
});

describe('AnomalyOutlookPanel - sections', () => {
  it.each(['now', 'none'] as const)(
    'shows the emergence section before the weather risks section when the risks attention is %s',
    (attention) => {
      renderPanel(
        queryResult({
          data: buildAnomalyOutlook({
            emergenceWindows: [buildEmergenceWindow({ attention: 'none' })],
            weatherRisks: [buildWeatherRiskEntry({ attention })]
          }),
          isFetching: false
        })
      );

      const emergence = sectionHeading(EMERGENCE_TITLE);
      const weatherRisks = sectionHeading(WEATHER_RISKS_TITLE);
      expect(
        emergence.compareDocumentPosition(weatherRisks) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(
        screen.getByRole('region', { name: EMERGENCE_TITLE })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('region', { name: WEATHER_RISKS_TITLE })
      ).toBeInTheDocument();
    }
  );

  it.each<[string, OutlookQuery]>([
    ['loading', queryResult()],
    [
      'failing',
      queryResult({ isFetching: false, isError: true, error: SERVER_ERROR })
    ],
    [
      'unavailable',
      queryResult({ data: buildUnavailableAnomalyOutlook(), isFetching: false })
    ]
  ])('shows no weather risks section while %s', (_label, query) => {
    renderPanel(query);

    expect(queryWeatherRisksHeading()).not.toBeInTheDocument();
  });

  it('keeps the empty emergence section when there are only weather risks', () => {
    renderPanel(
      queryResult({
        data: buildAnomalyOutlook({
          emergenceWindows: [],
          weatherRisks: [buildWeatherRiskEntry()]
        }),
        isFetching: false
      })
    );

    expect(
      screen.getByRole('region', { name: EMERGENCE_TITLE })
    ).toHaveTextContent(
      'No hay plagas con modelo de emergencia en el catálogo.'
    );
    expect(
      screen.getByRole('article', { name: 'Mildiu de la vid' })
    ).toBeInTheDocument();
  });

  it('shows the same pest in both sections', () => {
    renderPanel(
      queryResult({
        data: buildAnomalyOutlook({
          emergenceWindows: [
            buildEmergenceWindow({ slug: 'arana-roja', name: 'Araña roja' })
          ],
          weatherRisks: [
            buildWeatherRiskEntry({
              slug: 'arana-roja',
              name: 'Araña roja',
              category: 'pest'
            })
          ]
        }),
        isFetching: false
      })
    );

    expect(screen.getAllByRole('article', { name: 'Araña roja' })).toHaveLength(
      2
    );
  });
});

const NORTH_BED: LocationBedInfo = {
  id: 'bed-1',
  name: 'Bancal Norte',
  environment: 'outdoor'
};
const SOUTH_BED: LocationBedInfo = {
  id: 'bed-2',
  name: 'Bancal Sur',
  environment: 'outdoor'
};
const EMPTY_BED: LocationBedInfo = {
  id: 'bed-4',
  name: 'Bancal Este',
  environment: 'outdoor'
};
const INDOOR_BED: LocationBedInfo = {
  id: 'bed-3',
  name: 'Bancal Interior',
  environment: 'indoor'
};
const OUTDOOR_BEDS = [NORTH_BED, SOUTH_BED];
const NO_THREATS_TO_BED_CROPS = 'No amenaza a los cultivos de este bancal';

const THREATS_BY_BED = buildAnomalyOutlook({
  emergenceWindows: [
    buildEmergenceWindow({
      slug: 'pulgon-verde',
      name: 'Pulgón verde',
      affectedCrops: [
        buildOutlookCrop({
          plantInstanceId: 'inst-1',
          bedId: NORTH_BED.id,
          plantId: 'plant-tomate',
          plantSlug: 'tomate'
        })
      ]
    }),
    buildEmergenceWindow({ slug: 'trips', name: 'Trips', affectedCrops: [] })
  ],
  weatherRisks: [
    buildWeatherRiskEntry({
      slug: 'mildiu',
      name: 'Mildiu',
      attention: 'now',
      affectedCrops: [
        buildOutlookCrop({
          plantInstanceId: 'inst-2',
          bedId: SOUTH_BED.id,
          plantSlug: 'lechuga'
        })
      ]
    })
  ]
});

const UNTHREATENED = buildAnomalyOutlook({
  emergenceWindows: [buildEmergenceWindow({ affectedCrops: [] })]
});

function renderOutlook(
  data: AnomalyOutlook,
  route: string,
  panelProps: Partial<AnomalyOutlookPanelProps> = {}
) {
  return renderPanel(
    queryResult({ data, isFetching: false }),
    `/locations/loc-1/layout?tab=plagas${route}`,
    { beds: OUTDOOR_BEDS, ...panelProps }
  );
}

function queryCard(name: string): HTMLElement | null {
  return screen.queryByRole('article', { name });
}

describe('AnomalyOutlookPanel - my crops scope (US1)', () => {
  it.each([
    ['Pulgón verde', true],
    ['Mildiu', true],
    ['Trips', false]
  ])('lists %s among the threats to my crops: %s', (name, listed) => {
    renderOutlook(THREATS_BY_BED, '&scope=crops');

    expect(queryCard(name) !== null).toBe(listed);
  });

  it('starts with the threats to my crops', () => {
    renderOutlook(THREATS_BY_BED, '');

    expect(
      screen.getByRole('button', { name: 'Mis cultivos' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(queryCard('Pulgón verde')).toBeInTheDocument();
    expect(queryCard('Trips')).not.toBeInTheDocument();
  });

  it('hides the threats to no crop after choosing my crops', async () => {
    const user = userEvent.setup();
    renderOutlook(THREATS_BY_BED, '&scope=all');

    await user.click(screen.getByRole('button', { name: 'Mis cultivos' }));

    expect(queryCard('Trips')).not.toBeInTheDocument();
  });

  it('names the threatened crops after their plant', () => {
    renderOutlook(THREATS_BY_BED, '&scope=crops', {
      plantsById: new Map([['plant-tomate', { name: 'Tomate cherry' }]])
    });

    expect(screen.getByText('Tomate cherry')).toBeVisible();
  });

  it.each<[string, AnomalyOutlook, string, Partial<AnomalyOutlookPanelProps>]>([
    ['Sin cultivos registrados', UNTHREATENED, '&scope=crops', {}],
    [
      'Sin amenazas activas para tus cultivos',
      UNTHREATENED,
      '&scope=crops',
      { layoutBeds: [{ id: NORTH_BED.id, crops: [{}] }] }
    ],
    [
      'Sin cultivos en este bancal',
      THREATS_BY_BED,
      `&scope=crops&bed=${EMPTY_BED.id}`,
      { beds: [...OUTDOOR_BEDS, EMPTY_BED] }
    ]
  ])(
    'explains «%s» when my crops have nothing to show',
    (title, data, route, props) => {
      renderOutlook(data, route, props);

      expect(screen.getByRole('heading', { name: title })).toBeVisible();
    }
  );
});

describe('AnomalyOutlookPanel - bed filter (US3)', () => {
  it.each([
    ['Pulgón verde', false],
    ['Mildiu', true]
  ])('keeps %s for the crops of the chosen bed: %s', (name, listed) => {
    renderOutlook(THREATS_BY_BED, `&scope=crops&bed=${SOUTH_BED.id}`);

    expect(queryCard(name) !== null).toBe(listed);
  });

  it('keeps the regional threat but says it spares the chosen bed rather than every crop', () => {
    renderOutlook(THREATS_BY_BED, `&scope=all&bed=${SOUTH_BED.id}`);

    expect(
      within(screen.getByRole('article', { name: 'Pulgón verde' })).getByText(
        NO_THREATS_TO_BED_CROPS
      )
    ).toBeVisible();
  });

  it('leaves out the uncatalogued crops of other beds', () => {
    const data = buildAnomalyOutlook({
      cropsWithoutAnomalyList: [buildOutlookCrop({ bedId: NORTH_BED.id })]
    });

    renderOutlook(data, `&bed=${SOUTH_BED.id}`);

    expect(
      screen.queryByRole('heading', { name: 'Sin información todavía' })
    ).not.toBeInTheDocument();
  });

  it('shows every bed when the bed of the link is not in the location', () => {
    renderOutlook(THREATS_BY_BED, '&scope=crops&bed=missing-bed');

    expect(screen.getByRole('combobox', { name: 'Bancal' })).toHaveDisplayValue(
      'Todos los bancales'
    );
  });

  it('narrows my crops to the bed chosen in the selector', async () => {
    const user = userEvent.setup();
    renderOutlook(THREATS_BY_BED, '&scope=crops');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      'Bancal Sur'
    );

    expect(queryCard('Pulgón verde')).not.toBeInTheDocument();
  });
});

describe('AnomalyOutlookPanel - indoor beds (US5)', () => {
  it.each([
    ['Bancal de interior aislado del clima', true],
    ['Sin cultivos en este bancal', false]
  ])('with an indoor bed chosen shows the heading %s: %s', (name, shown) => {
    renderOutlook(THREATS_BY_BED, `&scope=crops&bed=${INDOOR_BED.id}`, {
      beds: [...OUTDOOR_BEDS, INDOOR_BED]
    });

    expect(screen.queryByRole('heading', { name }) !== null).toBe(shown);
  });

  it('explains the indoor beds when the location only has indoor beds', () => {
    renderOutlook(THREATS_BY_BED, '', { beds: [INDOOR_BED] });

    expect(
      screen.getByRole('heading', {
        name: 'Bancales de interior aislados del clima'
      })
    ).toBeVisible();
  });

  it('leaves out the outdoor threats when the location only has indoor beds', () => {
    renderOutlook(THREATS_BY_BED, '', { beds: [INDOOR_BED] });

    expect(queryCard('Pulgón verde')).not.toBeInTheDocument();
  });
});
