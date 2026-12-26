import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import EmergenceWindowCard from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/EmergenceWindowCard';
import { buildEmergenceWindowView } from '../../../../../fixtures/locations/buildAnomalyOutlook';

describe('EmergenceWindowCard address', () => {
  it('links to the anomaly by its slug', () => {
    render(
      <MemoryRouter>
        <ul>
          <EmergenceWindowCard
            window={buildEmergenceWindowView({
              slug: 'araña roja',
              name: 'Araña roja'
            })}
            asOf="2026-12-06"
          />
        </ul>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Araña roja' })).toHaveAttribute(
      'href',
      '/anomalies/ara%C3%B1a%20roja'
    );
  });
});
