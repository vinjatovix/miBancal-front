import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import EmergenceWindowCard from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/EmergenceWindowCard';
import { NO_CROP_CONTEXT } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/threatenedCropsView';
import type { RemedyPurpose } from '../../../../../../src/types/Anomaly/Anomaly';
import type {
  EmergenceWindow,
  OutlookAttention
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildEmergenceFlight,
  buildEmergenceWindowView,
  buildOutlookCrop,
  buildOutlookRemedy,
  buildThresholdForecast,
  buildThresholdReached,
  singleFlight,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

function remediesBlock(): HTMLElement {
  const heading = screen.getByRole('heading', { level: 5, name: 'Remedios' });
  if (!heading.parentElement) throw new Error('Missing remedies block');
  return heading.parentElement;
}

function renderCard(overrides: Partial<EmergenceWindow> = {}) {
  return render(
    <MemoryRouter>
      <ul>
        <EmergenceWindowCard
          window={buildEmergenceWindowView(overrides)}
          asOf="2026-12-06"
        />
      </ul>
    </MemoryRouter>
  );
}

describe('EmergenceWindowCard - summary', () => {
  it('labels the article with the pest name heading', () => {
    renderCard();

    expect(
      screen.getByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 4, name: 'Pulgón verde' })
    ).toBeInTheDocument();
  });

  it('shows the scientific name when present', () => {
    renderCard({ scientificName: 'Myzus persicae' });

    expect(screen.getByText('Myzus persicae')).toBeInTheDocument();
  });

  it('omits the scientific name when missing', () => {
    renderCard({ scientificName: undefined });

    expect(screen.queryByText('Myzus persicae')).not.toBeInTheDocument();
  });

  it.each<[OutlookAttention, string]>([
    ['now', 'Ahora'],
    ['soon', 'Pronto'],
    ['watch', 'Vigilar'],
    ['none', 'Nada por ahora'],
    [unknownValue('later'), 'No disponible']
  ])(
    'shows the %s attention as text with an accessible prefix',
    (attention, label) => {
      renderCard({ attention });

      const badge = screen.getByText(label).parentElement;
      expect(badge).toHaveTextContent(`Atención: ${label}`);
    }
  );

  it('marks the window as approximate when it is', () => {
    renderCard({
      approximate: true,
      flights: singleFlight([buildThresholdReached({ approximate: false })])
    });

    expect(screen.getByText('Aproximado')).toBeInTheDocument();
  });

  it('shows a single approximate mark when the window and its thresholds are', () => {
    renderCard({
      approximate: true,
      flights: singleFlight([
        buildThresholdReached({ point: 'start', approximate: true }),
        buildThresholdForecast({ point: 'peak', approximate: true })
      ])
    });

    expect(screen.getAllByText('Aproximado')).toHaveLength(1);
  });

  it('shows the accumulated degree days with one decimal, their start day and help', () => {
    renderCard({ accumulatedDegreeDays: 187.44, countFrom: '2026-03-01' });

    expect(
      screen.getByText('187,4 grados-día acumulados desde el 1 de marzo')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Es el calor sumado día a día. Cada vuelo, una nueva tanda de adultos, llega al alcanzar cierta cantidad.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/temporada/)).not.toBeInTheDocument();
  });

  it('replaces the degree days with the not-started notice', () => {
    renderCard({
      started: false,
      countFrom: '2027-01-01',
      accumulatedDegreeDays: 0
    });

    expect(
      screen.getByText(
        'El recuento empieza el 1 de enero de 2027; las fechas se calculan desde ese día.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/grados-día acumulados/)).not.toBeInTheDocument();
  });

  it.each([
    [
      1,
      'Faltan datos del tiempo de 1 día: el calor acumulado puede ser menor que el real.'
    ],
    [
      4,
      'Faltan datos del tiempo de 4 días: el calor acumulado puede ser menor que el real.'
    ]
  ])('warns about %i days without weather', (days, text) => {
    renderCard({ daysWithoutWeather: days });

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('shows no missing-weather notice when every day has weather', () => {
    renderCard({ daysWithoutWeather: 0 });

    expect(
      screen.queryByText(/Faltan datos del tiempo/)
    ).not.toBeInTheDocument();
  });
});

describe('EmergenceWindowCard - degree days detail', () => {
  it.each(['{Enter}', ' '])(
    'expands the degree days of each threshold with the keyboard (%s)',
    async (key) => {
      const user = userEvent.setup();
      renderCard({
        flights: singleFlight([
          buildThresholdReached({ point: 'start', degreeDays: 120 }),
          buildThresholdForecast({ point: 'peak', degreeDays: 250.5 })
        ])
      });
      const toggle = screen.getByRole('button', {
        name: 'Ver grados-día de cada momento'
      });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText('120 grados-día')).not.toBeVisible();

      toggle.focus();
      await user.keyboard(key);

      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      const detail = document.getElementById(
        toggle.getAttribute('aria-controls') ?? ''
      );
      expect(detail).toBeVisible();
      const rows = within(detail as HTMLElement).getAllByRole('term');
      expect(rows.map((row) => row.textContent)).toEqual([
        'Empieza a vigilar',
        'Momento de más presencia'
      ]);
      expect(screen.getByText('120 grados-día')).toBeVisible();
      expect(screen.getByText('250,5 grados-día')).toBeInTheDocument();
    }
  );

  it('groups the degree days under each flight in season order', async () => {
    const user = userEvent.setup();
    renderCard({
      flights: [
        buildEmergenceFlight({
          generation: 2,
          state: 'expected',
          thresholds: [
            buildThresholdForecast({ point: 'start', degreeDays: 900 })
          ]
        }),
        buildEmergenceFlight({
          generation: 1,
          state: 'over',
          thresholds: [
            buildThresholdReached({ point: 'start', degreeDays: 260 })
          ]
        })
      ]
    });
    const toggle = screen.getByRole('button', {
      name: 'Ver grados-día de cada momento'
    });

    await user.click(toggle);

    const detail = document.getElementById(
      toggle.getAttribute('aria-controls') ?? ''
    ) as HTMLElement;
    expect(detail).toHaveTextContent(
      'Primer vueloEmpieza a vigilar260 grados-díaSegundo vueloEmpieza a vigilar900 grados-día'
    );
  });
});

describe('EmergenceWindowCard - links and remedies', () => {
  it('links the pest name to its page', () => {
    renderCard({ slug: 'pulgon-verde' });

    expect(screen.getByRole('link', { name: 'Pulgón verde' })).toHaveAttribute(
      'href',
      '/anomalies/pulgon-verde'
    );
  });

  it('lists remedies in received order linking to their garden input', () => {
    renderCard({
      remedies: [
        buildOutlookRemedy({
          slug: 'jabon-potasico',
          name: 'Jabón potásico',
          purposes: ['preventive']
        }),
        buildOutlookRemedy({
          slug: 'aceite-de-neem',
          name: 'Aceite de neem',
          purposes: ['curative']
        })
      ]
    });

    const remedies = remediesBlock();
    const links = within(remedies).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/garden-inputs/jabon-potasico',
      '/garden-inputs/aceite-de-neem'
    ]);
    const items = within(remedies).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('preventivo');
    expect(items[1]).toHaveTextContent('curativo');
  });

  it('shows an unknown purpose as not available without hiding the remedy', () => {
    renderCard({
      remedies: [
        buildOutlookRemedy({
          name: 'Trampa cromática',
          purposes: [unknownValue<RemedyPurpose>('monitoring'), 'curative']
        })
      ]
    });

    const item = within(remediesBlock()).getByRole('listitem');
    expect(item).toHaveTextContent('Trampa cromática');
    expect(item).toHaveTextContent('no disponible y curativo');
  });

  it('explains that no remedy is linked when there are none', () => {
    renderCard({ remedies: [] });

    expect(
      screen.getByText('No hay remedios enlazados en el catálogo.')
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/sin riesgo|no hace falta/i)
    ).not.toBeInTheDocument();
  });
});

describe('EmergenceWindowCard - affected crops', () => {
  it('lists the crops it threatens under their bed', () => {
    render(
      <MemoryRouter>
        <ul>
          <EmergenceWindowCard
            window={buildEmergenceWindowView({
              affectedCrops: [buildOutlookCrop({ bedId: 'bed-1' })]
            })}
            asOf="2026-12-06"
            cropContext={{
              ...NO_CROP_CONTEXT,
              bedsById: new Map([['bed-1', { name: 'Bancal A' }]])
            }}
          />
        </ul>
      </MemoryRouter>
    );

    expect(
      within(
        screen.getByRole('list', { name: 'Cultivos amenazados' })
      ).getByText('Bancal A')
    ).toBeVisible();
  });
});
