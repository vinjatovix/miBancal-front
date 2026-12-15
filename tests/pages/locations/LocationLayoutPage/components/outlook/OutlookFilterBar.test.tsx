import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import OutlookFilterBar from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/OutlookFilterBar';
import type { OutlookFilterOption } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useOutlookFilters';

const BEDS: readonly OutlookFilterOption[] = [
  { id: 'bed-1', name: 'Bancal Tomates', environment: 'outdoor' },
  { id: 'bed-2', name: 'Invernadero Lechugas', environment: 'greenhouse' }
];

describe('OutlookFilterBar - scope', () => {
  it.each([
    ['all', 'Toda la zona'],
    ['crops', 'Mis cultivos']
  ] as const)('with the %s scope presses only «%s»', (scope, pressed) => {
    render(<OutlookFilterBar scope={scope} onScopeChange={vi.fn()} />);

    const pressedButtons = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-pressed') === 'true')
      .map((button) => button.textContent);
    expect(pressedButtons).toEqual([pressed]);
  });

  it.each([
    ['all', 'Mis cultivos', 'crops'],
    ['crops', 'Toda la zona', 'all']
  ] as const)(
    'from the %s scope, choosing «%s» asks for the %s scope',
    async (scope, button, expected) => {
      const user = userEvent.setup();
      const onScopeChange = vi.fn();
      render(<OutlookFilterBar scope={scope} onScopeChange={onScopeChange} />);

      await user.click(screen.getByRole('button', { name: button }));

      expect(onScopeChange).toHaveBeenCalledWith(expected);
    }
  );
});

describe('OutlookFilterBar - bed', () => {
  it('offers every bed of the location after all of them', () => {
    render(
      <OutlookFilterBar
        scope="all"
        onScopeChange={vi.fn()}
        availableBeds={BEDS}
        onBedChange={vi.fn()}
      />
    );

    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['Todos los bancales', 'Bancal Tomates', 'Invernadero Lechugas']);
  });

  it('disables the bed selector when the location has no beds', () => {
    render(
      <OutlookFilterBar
        scope="all"
        onScopeChange={vi.fn()}
        availableBeds={[]}
        onBedChange={vi.fn()}
      />
    );

    expect(screen.getByRole('combobox', { name: 'Bancal' })).toBeDisabled();
  });

  it.each([
    ['Bancal Tomates', null, 'bed-1'],
    ['Todos los bancales', 'bed-1', null]
  ])(
    'choosing «%s» asks for the matching bed',
    async (option, currentBedId, expected) => {
      const user = userEvent.setup();
      const onBedChange = vi.fn();
      render(
        <OutlookFilterBar
          scope="all"
          onScopeChange={vi.fn()}
          bedId={currentBedId}
          availableBeds={BEDS}
          onBedChange={onBedChange}
        />
      );

      await user.selectOptions(
        screen.getByRole('combobox', { name: 'Bancal' }),
        option
      );

      expect(onBedChange).toHaveBeenCalledWith(expected);
    }
  );
});
