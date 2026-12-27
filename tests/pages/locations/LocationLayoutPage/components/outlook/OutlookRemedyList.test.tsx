import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import OutlookRemedyList from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/OutlookRemedyList';
import { toRemedyView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/outlookRemedyView';
import { buildOutlookRemedy } from '../../../../../fixtures/locations/buildAnomalyOutlook';

describe('OutlookRemedyList', () => {
  it('links to the garden input by its slug', () => {
    const remedy = toRemedyView(
      buildOutlookRemedy({ slug: 'jabón potásico', name: 'Jabón potásico' })
    );

    render(
      <MemoryRouter>
        <OutlookRemedyList remedies={[remedy]} />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('link', { name: 'Jabón potásico' })
    ).toHaveAttribute('href', '/garden-inputs/jab%C3%B3n%20pot%C3%A1sico');
  });
});
