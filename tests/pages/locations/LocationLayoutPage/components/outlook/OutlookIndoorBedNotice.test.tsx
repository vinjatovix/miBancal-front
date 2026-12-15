import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import OutlookIndoorBedNotice from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/OutlookIndoorBedNotice';

describe('OutlookIndoorBedNotice', () => {
  it('renders informative notice with heading and explanation', () => {
    render(<OutlookIndoorBedNotice isFilterActive={false} />);

    expect(
      screen.getByRole('heading', {
        name: 'Bancales de interior aislados del clima'
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /Los cultivos en bancales de interior no reciben estimaciones/
      )
    ).toBeInTheDocument();
  });

  it('adjusts wording when a specific indoor bed is filtered', () => {
    render(<OutlookIndoorBedNotice isFilterActive={true} />);

    expect(
      screen.getByRole('heading', {
        name: 'Bancal de interior aislado del clima'
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Este bancal de interior no recibe estimaciones/)
    ).toBeInTheDocument();
  });
});
