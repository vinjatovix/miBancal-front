import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import '../../../../../src/i18n/messages/weather';
import LocationViewTabs from '../../../../../src/pages/locations/LocationLayoutPage/components/LocationViewTabs';
import type { LocationViewTab } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/locationTabNavigation';

const TAB_NAMES: ReadonlyArray<readonly [LocationViewTab, string]> = [
  ['plano', 'Plano'],
  ['clima', 'Clima'],
  ['plagas', 'Plagas y enfermedades']
];

function StatefulTabs({ initial }: { readonly initial: LocationViewTab }) {
  const [activeTab, setActiveTab] = useState<LocationViewTab>(initial);
  return <LocationViewTabs activeTab={activeTab} onChange={setActiveTab} />;
}

describe('LocationViewTabs', () => {
  it.each(TAB_NAMES)('renders the %s tab linked to its panel', (key, name) => {
    render(<StatefulTabs initial="plano" />);

    const tab = screen.getByRole('tab', { name });

    expect(tab).toHaveAttribute('id', `location-view-tab-${key}`);
    expect(tab).toHaveAttribute('aria-controls', `location-view-panel-${key}`);
  });

  it('keeps the full name of the pests tab next to its short label', () => {
    render(<StatefulTabs initial="plano" />);

    const tab = screen.getByRole('tab', { name: 'Plagas y enfermedades' });

    expect(within(tab).getByText('Plagas')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    expect(within(tab).getByText('Plagas y enfermedades')).not.toHaveAttribute(
      'aria-hidden'
    );
  });

  it('selects the active tab and leaves it as the only tab stop', () => {
    render(<StatefulTabs initial="plagas" />);

    const tabs = screen.getAllByRole('tab');

    expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual([
      'false',
      'false',
      'true'
    ]);
    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual([
      '-1',
      '-1',
      '0'
    ]);
  });

  it.each(['{ArrowRight}', '{ArrowDown}'])(
    'moves forward in a loop with %s',
    async (key) => {
      const user = userEvent.setup();
      render(<StatefulTabs initial="plano" />);
      await user.click(screen.getByRole('tab', { name: 'Plano' }));

      await user.keyboard(key);
      expect(screen.getByRole('tab', { name: 'Clima' })).toHaveFocus();
      await user.keyboard(key);
      expect(
        screen.getByRole('tab', { name: 'Plagas y enfermedades' })
      ).toHaveFocus();
      await user.keyboard(key);

      const plano = screen.getByRole('tab', { name: 'Plano' });
      expect(plano).toHaveFocus();
      expect(plano).toHaveAttribute('aria-selected', 'true');
    }
  );

  it.each(['{ArrowLeft}', '{ArrowUp}'])(
    'moves backward in a loop with %s',
    async (key) => {
      const user = userEvent.setup();
      render(<StatefulTabs initial="plano" />);
      await user.click(screen.getByRole('tab', { name: 'Plano' }));

      await user.keyboard(key);
      const plagas = screen.getByRole('tab', { name: 'Plagas y enfermedades' });
      expect(plagas).toHaveFocus();
      expect(plagas).toHaveAttribute('aria-selected', 'true');
      await user.keyboard(key);
      expect(screen.getByRole('tab', { name: 'Clima' })).toHaveFocus();
    }
  );
});
