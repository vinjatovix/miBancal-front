import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../../src/i18n/messages/beds';
import LocationLayoutHeader from '../../../../../src/pages/locations/LocationLayoutPage/components/LocationLayoutHeader';

describe('LocationLayoutHeader', () => {
  it('renders location title and subtitle without action buttons', () => {
    render(<LocationLayoutHeader locationName="Huerto" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Disposición de Huerto' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Coloca y mueve los bancales en el plano de este lugar.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
