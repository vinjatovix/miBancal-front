import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../../src/i18n/messages/beds';
import LocationLayoutHeader from '../../../../../src/pages/locations/LocationLayoutPage/components/LocationLayoutHeader';

describe('LocationLayoutHeader', () => {
  it('renders the location title as a heading only for screen readers', () => {
    render(<LocationLayoutHeader locationName="Huerto" />);

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'Disposición de Huerto'
    });
    expect(heading).toHaveClass('sr-only');
  });
});
