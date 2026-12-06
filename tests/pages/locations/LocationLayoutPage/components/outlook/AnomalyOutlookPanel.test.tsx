import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import AnomalyOutlookPanel, {
  type AnomalyOutlookPanelProps
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/AnomalyOutlookPanel';
import { ApiError } from '../../../../../../src/shared/errors/ApiError';
import type { AnomalyOutlook } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildUnavailableAnomalyOutlook,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

type OutlookQuery = AnomalyOutlookPanelProps['query'];

function queryResult(state: Partial<OutlookQuery> = {}): OutlookQuery {
  return {
    data: undefined,
    error: null,
    isError: false,
    isFetching: true,
    refetch: vi.fn(),
    ...state
  };
}

function renderPanel(query: OutlookQuery) {
  return render(
    <MemoryRouter>
      <AnomalyOutlookPanel query={query} />
    </MemoryRouter>
  );
}

const SERVER_ERROR = new ApiError('Server error', 500);
const LOADER_TEXT =
  'Calculando la perspectiva de tu zona. La primera consulta puede tardar unos segundos.';

describe('AnomalyOutlookPanel - loading and errors', () => {
  it('shows the first-request loader while there is no data', () => {
    renderPanel(queryResult());

    expect(screen.getByText(LOADER_TEXT)).toBeInTheDocument();
  });

  it('shows the error instead of the loader when the first request fails', () => {
    renderPanel(
      queryResult({ isFetching: false, isError: true, error: SERVER_ERROR })
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText(LOADER_TEXT)).not.toBeInTheDocument();
  });

  it('refetches from the retry of the error shown without data', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    renderPanel(
      queryResult({
        isFetching: false,
        isError: true,
        error: SERVER_ERROR,
        refetch
      })
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows the loader instead of the error while a retry is in flight', () => {
    renderPanel(
      queryResult({ isFetching: true, isError: true, error: SERVER_ERROR })
    );

    expect(screen.getByText(LOADER_TEXT)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides the refresh error while the outlook is being refetched', () => {
    renderPanel(
      queryResult({
        data: buildAnomalyOutlook(),
        isFetching: true,
        isError: true,
        error: SERVER_ERROR
      })
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
  });

  it('keeps the content under the error when a background refresh fails', () => {
    renderPanel(
      queryResult({
        data: buildAnomalyOutlook(),
        isFetching: false,
        isError: true,
        error: SERVER_ERROR
      })
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reintentar' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Plagas y enfermedades en tu zona' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Pulgón verde' })
    ).toBeInTheDocument();
  });
});

describe('AnomalyOutlookPanel - unavailable and empty', () => {
  it('guides to the locations page without site coordinates', () => {
    renderPanel(
      queryResult({ data: buildUnavailableAnomalyOutlook(), isFetching: false })
    );

    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('Fija la ubicación en el mapa');
    expect(note).toHaveTextContent(
      'Para calcular qué plagas vigilar necesitamos saber dónde está la ubicación.'
    );
    expect(
      screen.getByRole('link', { name: 'Ir a ubicaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it.each<[string, AnomalyOutlook]>([
    [
      'an unknown reason',
      buildUnavailableAnomalyOutlook({ reason: unknownValue('archived') })
    ],
    [
      'an unknown status',
      buildUnavailableAnomalyOutlook({ status: unknownValue('pending') })
    ]
  ])('shows the generic unavailable state for %s', (_label, data) => {
    renderPanel(queryResult({ data, isFetching: false }));

    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('Perspectiva no disponible');
    expect(note).toHaveTextContent(
      'La perspectiva de plagas no está disponible para esta ubicación.'
    );
    expect(
      screen.getByRole('link', { name: 'Ir a ubicaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it('explains that the catalog has no emergence model when there are no windows', () => {
    const { container } = renderPanel(
      queryResult({
        data: buildAnomalyOutlook({ emergenceWindows: [] }),
        isFetching: false
      })
    );

    expect(
      screen.getByText('No hay plagas con modelo de emergencia en el catálogo.')
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/sin riesgo/i);
  });
});
