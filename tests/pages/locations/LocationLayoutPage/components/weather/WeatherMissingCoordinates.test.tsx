import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import WeatherMissingCoordinates from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/WeatherMissingCoordinates';

function renderMissing() {
  return render(
    <MemoryRouter>
      <WeatherMissingCoordinates />
    </MemoryRouter>
  );
}

describe('WeatherMissingCoordinates', () => {
  it('muestra el estado guía sin consultar el clima', () => {
    renderMissing();

    expect(screen.getByText(/no tiene coordenadas/i)).toBeInTheDocument();
  });

  it('ofrece un acceso para definir la ubicación', () => {
    renderMissing();

    const action = screen.getByRole('link', {
      name: /definir la ubicación/i
    });
    expect(action).toHaveAttribute('href', '/locations');
  });
});
