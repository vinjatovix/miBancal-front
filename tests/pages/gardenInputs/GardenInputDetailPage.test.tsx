import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import GardenInputDetailPage from '../../../src/pages/gardenInputs/GardenInputDetail/GardenInputDetailPage';
import { getAnomalyList } from '../../../src/services/anomalies.service';
import {
  getGardenInput,
  getGardenInputWithMeta
} from '../../../src/services/gardenInputs.service';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { ADMIN_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import {
  buildGardenInput,
  buildRecipe
} from '../../fixtures/gardenInputs/gardenInputFixtures';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

vi.mock('../../../src/services/anomalies.service', () => ({
  getAnomalyList: vi.fn()
}));

vi.mock('../../../src/services/gardenInputs.service', () => ({
  getGardenInput: vi.fn(),
  getGardenInputWithMeta: vi.fn()
}));

const mockedGetAnomalyList = vi.mocked(getAnomalyList);
const mockedGetGardenInput = vi.mocked(getGardenInput);
const mockedGetGardenInputWithMeta = vi.mocked(getGardenInputWithMeta);

describe('GardenInputDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetAnomalyList.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 100, totalItems: 0, totalPages: 0 }
    });
    mockedGetGardenInputWithMeta.mockResolvedValue({
      gardenInput: buildGardenInput(),
      etag: 'W/"test-etag"'
    });
  });

  it('renders garden input hero information with name and category', async () => {
    const input = buildGardenInput({
      name: 'Purín de ortiga',
      category: 'defense',
      actions: []
    });
    mockedGetGardenInput.mockResolvedValue(input);

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/purin-ortiga',
      path: '/garden-inputs/:slug'
    });

    const heading = await screen.findByRole('heading', {
      level: 1,
      name: 'Purín de ortiga'
    });
    expect(heading).toBeInTheDocument();
    expect(screen.getByText('Defensa')).toBeInTheDocument();
  });

  it('renders indicated anomalies section between hero and recipes when treated anomalies exist', async () => {
    const input = buildGardenInput({
      slug: 'caldo-bordeles',
      name: 'Caldo bordelés'
    });
    mockedGetGardenInput.mockResolvedValue(input);
    mockedGetAnomalyList.mockResolvedValue({
      data: [
        {
          id: 'a-1',
          slug: 'oidio',
          name: 'Oídio',
          category: 'disease',
          status: 'ACTIVE'
        }
      ],
      pagination: { page: 1, limit: 100, totalItems: 1, totalPages: 1 }
    });

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/caldo-bordeles',
      path: '/garden-inputs/:slug'
    });

    const heroHeading = await screen.findByRole('heading', {
      level: 1,
      name: 'Caldo bordelés'
    });
    const indicatedHeading = await screen.findByRole('heading', {
      level: 2,
      name: 'Indicado contra'
    });
    const recipesHeading = screen.getByRole('heading', {
      level: 2,
      name: 'Recetas de elaboración'
    });
    const anomalyLink = screen.getByRole('link', { name: /Oídio/i });

    expect(indicatedHeading).toBeInTheDocument();
    expect(anomalyLink).toHaveAttribute('href', '/anomalies/oidio');
    expect(
      heroHeading.compareDocumentPosition(indicatedHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      indicatedHeading.compareDocumentPosition(recipesHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('omits indicated anomalies section when input has no treated anomalies', async () => {
    const input = buildGardenInput({
      slug: 'compost-maduro',
      name: 'Compost maduro'
    });
    mockedGetGardenInput.mockResolvedValue(input);
    mockedGetAnomalyList.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 100, totalItems: 0, totalPages: 0 }
    });

    const { queryClient } = renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/compost-maduro',
      path: '/garden-inputs/:slug'
    });

    await screen.findByRole('heading', { level: 1, name: 'Compost maduro' });

    await waitFor(() => {
      expect(mockedGetAnomalyList).toHaveBeenCalledWith(
        expect.objectContaining({
          filters: { remedy: 'compost-maduro' }
        })
      );
      expect(queryClient.isFetching()).toBe(0);
    });

    expect(screen.queryByText('Indicado contra')).not.toBeInTheDocument();
  });

  it('renders collapsible recipe cards for each recipe', async () => {
    const recipe = buildRecipe({ name: 'Receta de ortiga concentrada' });
    const input = buildGardenInput({ recipes: [recipe] });
    mockedGetGardenInput.mockResolvedValue(input);

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/purin-ortiga',
      path: '/garden-inputs/:slug'
    });

    const recipeTitle = await screen.findByText('Receta de ortiga concentrada');
    expect(recipeTitle).toBeInTheDocument();
  });

  it('renders commercial guidance notice and preserves heading when input has no recipes', async () => {
    const input = buildGardenInput({ recipes: [] });
    mockedGetGardenInput.mockResolvedValue(input);

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/caolin',
      path: '/garden-inputs/:slug'
    });

    const heading = await screen.findByRole('heading', {
      level: 2,
      name: 'Recetas de elaboración'
    });
    const commercialNotice = await screen.findByText(
      'Al tratarse de un producto comercial o de formulación industrial, consulta la dosis y el modo de aplicación en la etiqueta del fabricante.'
    );

    expect(heading).toBeInTheDocument();
    expect(commercialNotice).toBeInTheDocument();
  });

  it('renders NotFound view when api returns 404', async () => {
    mockedGetGardenInput.mockRejectedValue(new ApiError('Not found', 404));

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/no-existe',
      path: '/garden-inputs/:slug'
    });

    const notFoundHeading = await screen.findByRole('heading', {
      level: 1,
      name: 'Insumo no encontrado'
    });
    expect(notFoundHeading).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Volver al catálogo de insumos' })
    ).toHaveAttribute('href', '/garden-inputs');
  });

  it('opens edit modal when editor clicks edit button', async () => {
    const user = userEvent.setup();
    const input = buildGardenInput();
    mockedGetGardenInput.mockResolvedValue(input);

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/purin-ortiga',
      path: '/garden-inputs/:slug',
      initialToken: ADMIN_TEST_TOKEN
    });

    const editButton = await screen.findByRole('button', { name: 'Editar' });
    await user.click(editButton);

    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeInTheDocument();
  });

  it('opens delete dialog when editor clicks delete button', async () => {
    const user = userEvent.setup();
    const input = buildGardenInput();
    mockedGetGardenInput.mockResolvedValue(input);

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/purin-ortiga',
      path: '/garden-inputs/:slug',
      initialToken: ADMIN_TEST_TOKEN
    });

    const deleteButton = await screen.findByRole('button', {
      name: 'Eliminar'
    });
    await user.click(deleteButton);

    expect(
      screen.getByRole('heading', { name: '¿Eliminar insumo?' })
    ).toBeInTheDocument();
  });

  it('renders ErrorResponse and allows retry when api returns an error', async () => {
    const user = userEvent.setup();
    mockedGetGardenInput.mockRejectedValue(
      new ApiError('Error de servidor', 500)
    );

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/purin-ortiga',
      path: '/garden-inputs/:slug'
    });

    const retryButton = await screen.findByRole('button', {
      name: 'Reintentar'
    });
    expect(retryButton).toBeInTheDocument();

    await user.click(retryButton);

    expect(mockedGetGardenInput).toHaveBeenCalledTimes(2);
  });

  it('closes edit modal when clicking cancel inside modal', async () => {
    const user = userEvent.setup();
    const input = buildGardenInput();
    mockedGetGardenInput.mockResolvedValue(input);

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/purin-ortiga',
      path: '/garden-inputs/:slug',
      initialToken: ADMIN_TEST_TOKEN
    });

    const editButton = await screen.findByRole('button', { name: 'Editar' });
    await user.click(editButton);

    const cancelButton = screen.getByRole('button', { name: 'Cancelar' });
    await user.click(cancelButton);

    expect(
      screen.queryByRole('button', { name: 'Guardar cambios' })
    ).not.toBeInTheDocument();
  });

  it('closes delete dialog when clicking cancel inside dialog', async () => {
    const user = userEvent.setup();
    const input = buildGardenInput();
    mockedGetGardenInput.mockResolvedValue(input);

    renderWithProviders(<GardenInputDetailPage />, {
      route: '/garden-inputs/purin-ortiga',
      path: '/garden-inputs/:slug',
      initialToken: ADMIN_TEST_TOKEN
    });

    const deleteButton = await screen.findByRole('button', {
      name: 'Eliminar'
    });
    await user.click(deleteButton);

    const cancelButton = screen.getByRole('button', { name: 'Cancelar' });
    await user.click(cancelButton);

    expect(
      screen.queryByRole('heading', { name: '¿Eliminar insumo?' })
    ).not.toBeInTheDocument();
  });
});
