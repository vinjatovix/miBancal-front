import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import { buildEmergenceOutlookView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/emergenceOutlookView';
import EmergenceWindowList from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/EmergenceWindowList';
import type {
  EmergenceWindow,
  OutlookAttention
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildEmergenceWindow,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

function windowNamed(
  name: string,
  attention: OutlookAttention,
  slug = name.toLowerCase()
): EmergenceWindow {
  return buildEmergenceWindow({ name, slug, attention });
}

function renderList(windows: readonly EmergenceWindow[]) {
  const view = buildEmergenceOutlookView(
    buildAnomalyOutlook({ emergenceWindows: windows })
  );
  if (view.kind !== 'available') throw new Error('Expected available view');
  return render(
    <MemoryRouter>
      <EmergenceWindowList
        asOf={view.asOf}
        prominent={view.prominent}
        quiet={view.quiet}
        unrated={view.unrated}
      />
    </MemoryRouter>
  );
}

function cardNames(): string[] {
  return screen
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent ?? '');
}

function quietToggle(): HTMLElement {
  return screen.getByRole('button', { name: /^Sin atención por ahora/ });
}

describe('EmergenceWindowList - order', () => {
  it('renders every window ordered by attention, then by name ignoring case and accents', async () => {
    const user = userEvent.setup();
    renderList([
      windowNamed('Trips', 'none'),
      windowNamed('Oruga', unknownValue('later')),
      windowNamed('Mosca', 'watch'),
      windowNamed('araña', 'now'),
      windowNamed('Gusano', 'soon'),
      windowNamed('Ácaro', 'now')
    ]);

    await user.click(quietToggle());

    expect(cardNames()).toEqual([
      'Ácaro',
      'araña',
      'Gusano',
      'Mosca',
      'Trips',
      'Oruga'
    ]);
    expect(
      within(
        screen.getByRole('list', { name: 'Plagas que vigilar' })
      ).getAllByRole('article')
    ).toHaveLength(4);
  });
});

describe('EmergenceWindowList - quiet group', () => {
  it('folds the windows without attention behind a counted toggle', () => {
    renderList([
      windowNamed('Pulgón', 'now'),
      windowNamed('Trips', 'none'),
      windowNamed('Mosca blanca', 'none')
    ]);

    const toggle = quietToggle();
    expect(toggle).toHaveTextContent('Sin atención por ahora (2)');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const group = document.getElementById(
      toggle.getAttribute('aria-controls') ?? ''
    );
    expect(group).not.toBeVisible();
    expect(screen.getByRole('heading', { name: 'Pulgón' })).toBeVisible();
  });

  it('expands the group with the keyboard', async () => {
    const user = userEvent.setup();
    renderList([windowNamed('Pulgón', 'now'), windowNamed('Trips', 'none')]);
    const toggle = quietToggle();
    toggle.focus();

    await user.keyboard('{Enter}');

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const quietList = screen.getByRole('list', {
      name: 'Plagas sin atención por ahora'
    });
    expect(quietList).toBeVisible();
    expect(
      within(quietList).getByRole('article', { name: 'Trips' })
    ).toBeInTheDocument();
  });

  it('collapses the expanded group with the keyboard', async () => {
    const user = userEvent.setup();
    renderList([windowNamed('Pulgón', 'now'), windowNamed('Trips', 'none')]);
    const toggle = quietToggle();
    await user.click(toggle);
    toggle.focus();

    await user.keyboard(' ');

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByRole('heading', { name: 'Trips', hidden: true })
    ).not.toBeVisible();
  });

  it('keeps windows with unknown attention visible while the group is collapsed', () => {
    renderList([
      windowNamed('Trips', 'none'),
      windowNamed('Oruga', unknownValue('later'))
    ]);

    expect(screen.getByRole('heading', { name: 'Oruga' })).toBeVisible();
    expect(quietToggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows no toggle when no window is quiet', () => {
    renderList([windowNamed('Pulgón', 'now')]);

    expect(
      screen.queryByRole('button', { name: /^Sin atención por ahora/ })
    ).not.toBeInTheDocument();
  });

  it('says that no pest needs attention when every window is quiet', async () => {
    const user = userEvent.setup();
    const { container } = renderList([
      windowNamed('Trips', 'none'),
      windowNamed('Mosca blanca', 'none')
    ]);

    expect(
      screen.getByText(
        'Ninguna plaga pide atención ahora ni pronto según el clima.'
      )
    ).toBeInTheDocument();
    await user.click(quietToggle());
    expect(screen.getByRole('heading', { name: 'Trips' })).toBeVisible();
    expect(container.textContent).not.toMatch(/sin riesgo/i);
  });
});
