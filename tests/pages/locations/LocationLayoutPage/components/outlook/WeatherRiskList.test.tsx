import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import WeatherRiskList from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/WeatherRiskList';
import { buildWeatherRiskSectionView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskView';
import type {
  OutlookAttention,
  WeatherRiskEntry
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildWeatherRiskEntry,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const PROMINENT_LIST = 'Enfermedades y plagas que vigilar';
const QUIET_LIST = 'Enfermedades y plagas sin atención por ahora';
const UNRATED_LIST = 'Enfermedades y plagas sin nivel de atención disponible';
const ALL_QUIET =
  'Ninguna enfermedad ni plaga está en temporada ni tiene condiciones de infección en los días mostrados.';

function risk(name: string, attention: OutlookAttention): WeatherRiskEntry {
  return buildWeatherRiskEntry({
    name,
    slug: name.toLowerCase(),
    attention
  });
}

function renderList(weatherRisks: readonly WeatherRiskEntry[]) {
  const view = buildWeatherRiskSectionView(
    buildAnomalyOutlook({ weatherRisks })
  );
  if (view === null) throw new Error('Expected available view');
  return render(
    <MemoryRouter>
      <WeatherRiskList
        asOf={view.asOf}
        prominent={view.prominent}
        quiet={view.quiet}
        unrated={view.unrated}
      />
    </MemoryRouter>
  );
}

function cardNames(list: HTMLElement): string[] {
  return within(list)
    .getAllByRole('heading', { level: 4, hidden: true })
    .map((heading) => heading.textContent ?? '');
}

function quietToggle(): HTMLElement {
  return screen.getByRole('button', { name: /^Sin atención por ahora/ });
}

describe('WeatherRiskList - order', () => {
  it('lists now, soon and watch in that order', () => {
    renderList([
      risk('Vigilar', 'watch'),
      risk('Ahora', 'now'),
      risk('Pronto', 'soon')
    ]);

    expect(
      cardNames(screen.getByRole('list', { name: PROMINENT_LIST }))
    ).toEqual(['Ahora', 'Pronto', 'Vigilar']);
  });

  it('orders by name ignoring case and accents when the attention is the same', () => {
    renderList([
      risk('Botrytis', 'watch'),
      risk('ácaro', 'watch'),
      risk('Alternaria', 'watch')
    ]);

    expect(
      cardNames(screen.getByRole('list', { name: PROMINENT_LIST }))
    ).toEqual(['ácaro', 'Alternaria', 'Botrytis']);
  });

  it('lists the entries without a known attention in their own visible list after', () => {
    renderList([risk('Rara', unknownValue('later')), risk('Ahora', 'now')]);

    const lists = screen.getAllByRole('list', {
      name: new RegExp(`^(${PROMINENT_LIST}|${UNRATED_LIST})$`)
    });
    expect(lists.map((list) => list.getAttribute('aria-label'))).toEqual([
      PROMINENT_LIST,
      UNRATED_LIST
    ]);
    expect(cardNames(lists[1])).toEqual(['Rara']);
    expect(screen.getByRole('article', { name: 'Rara' })).toBeVisible();
  });
});

describe('WeatherRiskList - quiet entries', () => {
  it('folds the quiet entries after the prominent ones with their number', () => {
    renderList([
      risk('Oídio', 'none'),
      risk('Ahora', 'now'),
      risk('Botrytis', 'none'),
      risk('Rara', unknownValue('later'))
    ]);

    const toggle = screen.getByRole('button', {
      name: 'Sin atención por ahora (2)'
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const quietList = screen.getByRole('list', {
      name: QUIET_LIST,
      hidden: true
    });
    expect(toggle).toHaveAttribute(
      'aria-controls',
      quietList.parentElement?.id
    );
    expect(quietList).not.toBeVisible();
    expect(
      screen
        .getByRole('list', { name: PROMINENT_LIST })
        .compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      toggle.compareDocumentPosition(
        screen.getByRole('list', { name: UNRATED_LIST })
      ) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('expands the quiet entries with the keyboard', async () => {
    const user = userEvent.setup();
    renderList([risk('Oídio', 'none'), risk('Botrytis', 'none')]);

    quietToggle().focus();
    await user.keyboard('{Enter}');

    expect(quietToggle()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list', { name: QUIET_LIST })).toBeVisible();
    expect(cardNames(screen.getByRole('list', { name: QUIET_LIST }))).toEqual([
      'Botrytis',
      'Oídio'
    ]);
  });

  it('says that nothing needs attention when every entry is quiet', async () => {
    const user = userEvent.setup();
    renderList([risk('Oídio', 'none')]);

    expect(screen.getByText(ALL_QUIET)).toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: PROMINENT_LIST })
    ).not.toBeInTheDocument();

    await user.click(quietToggle());

    expect(screen.getByRole('article', { name: 'Oídio' })).toBeVisible();
  });

  it('does not say that nothing needs attention when some entry needs it', () => {
    renderList([risk('Oídio', 'none'), risk('Ahora', 'now')]);

    expect(screen.queryByText(ALL_QUIET)).not.toBeInTheDocument();
  });
});
