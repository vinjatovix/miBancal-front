import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LayoutDataStatus from '../../../../src/components/beds/layout/LayoutDataStatus';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const NO_ERROR = { error: null, retry: () => {} };
const SERVER_ERROR = new ApiError('Server error', 500);

function failing(retry = vi.fn()) {
  return { error: SERVER_ERROR, retry };
}

describe('LayoutDataStatus', () => {
  it('renders nothing without loading or errors', () => {
    const { container } = renderWithProviders(
      <LayoutDataStatus
        isLoading={false}
        crops={NO_ERROR}
        plants={NO_ERROR}
        associations={NO_ERROR}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the spinner while a read is loading', async () => {
    renderWithProviders(
      <LayoutDataStatus
        isLoading
        crops={NO_ERROR}
        plants={NO_ERROR}
        associations={NO_ERROR}
      />
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Cargando cultivos y asociaciones...'
    );
  });

  it.each([
    ['crops', 'No se pudieron cargar los cultivos'],
    ['plants', 'No se pudieron cargar los datos de las plantas'],
    ['associations', 'No se pudieron cargar las asociaciones']
  ] as const)(
    'shows the %s error with its own title and retry',
    async (read, title) => {
      const user = userEvent.setup();
      const retry = vi.fn();
      const reads = {
        crops: NO_ERROR,
        plants: NO_ERROR,
        associations: NO_ERROR
      };

      renderWithProviders(
        <LayoutDataStatus
          isLoading={false}
          {...reads}
          {...{ [read]: failing(retry) }}
        />
      );

      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      await user.click(screen.getByRole('button', { name: 'Reintentar' }));
      expect(retry).toHaveBeenCalledTimes(1);
    }
  );

  it('shows one error per failed read', () => {
    renderWithProviders(
      <LayoutDataStatus
        isLoading={false}
        crops={failing()}
        plants={NO_ERROR}
        associations={failing()}
      />
    );

    expect(screen.getAllByRole('heading')).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Reintentar' })).toHaveLength(
      2
    );
  });
});
