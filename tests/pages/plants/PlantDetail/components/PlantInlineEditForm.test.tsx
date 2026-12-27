import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../../src/i18n/core/t';
import { PlantInlineEditForm } from '../../../../../src/pages/plants/PlantDetail/components/PlantInlineEditForm';
import {
  buildPlant,
  buildPlantWithAnomalies,
  buildPlantWithThermal
} from '../../../../fixtures/plants/buildPlant';
import { anomalySummaryPage } from '../../../../fixtures/anomalies/anomalySummaryPage';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../../fixtures/anomalies/buildAnomalySummary';
import { listFamilyItemsResponse } from '../../../../fixtures/families/listFamilyItems';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';
import { unmountAndRestoreGlobals } from '../../../../test-utils/restoreGlobals';
import {
  errorResponse,
  okResponse,
  requestBodyOf,
  stubFetchByRequest,
  stubFetchError,
  stubFetchOk
} from '../../../../test-utils/stubFetch';

beforeEach(() => {
  stubFetchByRequest((url) =>
    okResponse(
      url.includes('/api/v1/families')
        ? listFamilyItemsResponse
        : anomalySummaryPage([])
    )
  );
});

afterEach(unmountAndRestoreGlobals);

describe('PlantInlineEditForm', () => {
  it('renders all sections and cancel/submit buttons', () => {
    const plant = buildPlant({ id: 'p-1' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    expect(screen.getByText('Identidad y clasificación')).toBeInTheDocument();
    expect(
      screen.getByText('Rasgos botánicos y biológicos')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Fenología, siembra y recolección')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Requisitos edafoclimáticos y cultivo')
    ).toBeInTheDocument();
    expect(screen.getByText('Notas agronómicas')).toBeInTheDocument();
    expect(screen.getByText('Fotografía y recursos')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Cancelar' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeInTheDocument();
  });

  it('calls onCancel directly when form is pristine', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const plant = buildPlant({ id: 'p-1' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={onCancel}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalled();
  });

  it('opens cancel confirmation modal when cancelling dirty form', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({ id: 'p-1' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/nombre común principal/i), ' extra');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('calls onCancel when user confirms cancellation in modal', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const plant = buildPlant({ id: 'p-1' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={onCancel}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/nombre común principal/i), ' extra');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    const dialog = screen.getByRole('alertdialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Descartar cambios' })
    );

    expect(onCancel).toHaveBeenCalled();
  });

  it('keeps form open when user cancels confirmation modal', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const plant = buildPlant({ id: 'p-1' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={onCancel}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/nombre común principal/i), ' extra');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    const dialog = screen.getByRole('alertdialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Continuar editando' })
    );

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('submits update request with If-Match etag and calls onSuccess', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    const plant = buildPlant({ id: 'p-1' });
    const updated = buildPlant({ id: 'p-1', version: 2 });
    stubFetchOk(updated, { ETag: '"2"' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={onSuccess}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      await screen.findByRole('button', { name: 'Guardar cambios' })
    ).toBeInTheDocument();
    expect(onSuccess).toHaveBeenCalledWith(updated, '"2"');
  });

  it('allows adding a note item in the form', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({
      id: 'p-1',
      knowledge: { ...buildPlant().knowledge, notes: [] }
    });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const addNoteBtn = screen.getByRole('button', { name: 'Añadir nota' });
    await user.click(addNoteBtn);

    const noteInput = screen.getByPlaceholderText(
      'Escribe una recomendación agronómica o nota de cultivo...'
    );
    await user.type(noteInput, 'Proteger de heladas tardías');

    expect(noteInput).toHaveValue('Proteger de heladas tardías');
  });

  it('allows removing an existing note item in the form', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({
      id: 'p-1',
      knowledge: {
        ...buildPlant().knowledge,
        notes: ['Nota inicial existente']
      }
    });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const removeBtn = screen.getByRole('button', { name: 'Eliminar nota' });
    await user.click(removeBtn);

    expect(
      screen.queryByDisplayValue('Nota inicial existente')
    ).not.toBeInTheDocument();
  });

  it('allows adding a YouTube video resource link', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({
      id: 'p-1',
      knowledge: {
        ...buildPlant().knowledge,
        resources: [{ type: 'image', url: 'https://example.com/img.jpg' }]
      }
    });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const addVideoBtn = screen.getByRole('button', {
      name: 'Añadir enlace de vídeo'
    });
    await user.click(addVideoBtn);

    const videoUrlInput = screen.getByPlaceholderText(
      'https://www.youtube.com/watch?v=...'
    );
    await user.type(videoUrlInput, 'https://www.youtube.com/watch?v=tutorial');

    expect(videoUrlInput).toHaveValue(
      'https://www.youtube.com/watch?v=tutorial'
    );
  });

  it('displays 412 conflict banner and emits error toast when update fails with precondition', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({ id: 'p-1' });
    stubFetchError(412, { message: 'Precondition Failed' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    const conflictTitle = await screen.findByText('Conflicto de edición');
    expect(conflictTitle).toBeInTheDocument();

    const toastRegion = await screen.findByRole('region', {
      name: t('toast.region_label')
    });
    const toastAlert = within(toastRegion).getByRole('alert');
    expect(toastAlert).toHaveClass('toast-item--error');
    expect(toastAlert).toHaveTextContent(t('toast.concurrent_modification'));
  });

  it('calls onReload when clicking reload button on 412 conflict banner', async () => {
    const user = userEvent.setup();
    const onReload = vi.fn();
    const plant = buildPlant({ id: 'p-1' });
    stubFetchError(412, { message: 'Precondition Failed' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={onReload}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    const reloadBtn = await screen.findByRole('button', {
      name: 'Recargar datos actuales'
    });

    await user.click(reloadBtn);

    expect(onReload).toHaveBeenCalled();
  });

  it('renders delete button in edit form actions', () => {
    const plant = buildPlant({ id: 'p-1' });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Eliminar' })
    ).toBeInTheDocument();
  });

  it('deletes plant upon confirmation and navigates to plants catalog', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({ id: 'p-1' });
    stubFetchOk(undefined);

    renderWithProviders(
      <Routes>
        <Route
          path="/plants/:slug"
          element={
            <PlantInlineEditForm
              plant={plant}
              etag='"1"'
              onCancel={vi.fn()}
              onSuccess={vi.fn()}
              onReload={vi.fn()}
            />
          }
        />
        <Route path="/plants" element={<div>PLANTS CATALOG</div>} />
      </Routes>,
      { route: `/plants/${plant.id}` }
    );

    const deleteBtn = screen.getByRole('button', { name: 'Eliminar' });
    await user.click(deleteBtn);

    const dialog = await screen.findByRole('dialog');
    const confirmBtn = within(dialog).getByRole('button', { name: 'Eliminar' });
    await user.click(confirmBtn);

    expect(await screen.findByText('PLANTS CATALOG')).toBeInTheDocument();
  });

  it('maps dot-notation API validation error paths and renders general error for unmapped paths', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({ id: 'p-1' });
    stubFetchError(400, {
      message: 'Validation failed',
      errors: {
        'identity.name.primary': 'Nombre inválido en edición',
        'custom.backend.rule': 'Error no mapeado en edición'
      }
    });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const submitBtn = screen.getByRole('button', { name: 'Guardar cambios' });
    await user.click(submitBtn);

    expect(
      await screen.findByText('Nombre inválido en edición')
    ).toBeInTheDocument();
    const toastRegion = await screen.findByRole('region', {
      name: t('toast.region_label')
    });
    const toastAlert = within(toastRegion).getByRole('alert');
    expect(toastAlert).toHaveClass('toast-item--error');
    expect(toastAlert).toHaveTextContent('Error no mapeado en edición');
    expect(
      document.querySelector('.plant-form > .plant-form__error')
    ).toBeNull();
  });

  describe('anomalies', () => {
    const MILDIU = buildAnomalySummary();

    function stubAnomalyEditFetch(updated = buildPlant({ id: 'p-1' })) {
      return stubFetchByRequest((url) => {
        if (url.includes('/api/v1/anomalies')) {
          return okResponse(anomalySummaryPage([MILDIU]));
        }
        return okResponse(updated, { ETag: '"2"' });
      });
    }

    function renderEditForm(onSuccess = vi.fn()) {
      renderWithProviders(
        <PlantInlineEditForm
          plant={buildPlantWithAnomalies(['mildiu'], { id: 'p-1' })}
          etag='"1"'
          onCancel={vi.fn()}
          onSuccess={onSuccess}
          onReload={vi.fn()}
        />
      );
      return onSuccess;
    }

    it('patches without anomalies when the list was not touched', async () => {
      const user = userEvent.setup();
      const fetchMock = stubAnomalyEditFetch();
      const onSuccess = renderEditForm();

      await screen.findByRole('button', { name: 'Quitar Mildiu' });
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
      expect(requestBodyOf(fetchMock, 'PATCH')).not.toHaveProperty('anomalies');
    });

    it('patches anomalies with null when the list is emptied', async () => {
      const user = userEvent.setup();
      const fetchMock = stubAnomalyEditFetch();
      const onSuccess = renderEditForm();

      await user.click(
        await screen.findByRole('button', { name: 'Quitar Mildiu' })
      );
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
      expect(requestBodyOf(fetchMock, 'PATCH')?.anomalies).toBeNull();
    });
  });

  describe('retired anomalies', () => {
    const OIDIO = buildRetiredAnomalySummary({ slug: 'oidio', name: 'Oídio' });
    const MILDIU = buildAnomalySummary();

    function stubRetiredFetch() {
      return stubFetchByRequest((url) => {
        if (url.includes('filter[slug][in]')) {
          return okResponse(anomalySummaryPage([OIDIO]));
        }
        if (url.includes('/api/v1/anomalies')) {
          return okResponse(anomalySummaryPage([MILDIU, OIDIO]));
        }
        return okResponse(buildPlant({ id: 'p-1' }), { ETag: '"2"' });
      });
    }

    function renderWithRetired() {
      const onSuccess = vi.fn();
      renderWithProviders(
        <PlantInlineEditForm
          plant={buildPlantWithAnomalies(['oidio'], { id: 'p-1' })}
          etag='"1"'
          onCancel={vi.fn()}
          onSuccess={onSuccess}
          onReload={vi.fn()}
        />
      );
      return onSuccess;
    }

    async function addMildiu(user: ReturnType<typeof userEvent.setup>) {
      await user.type(
        screen.getByRole('combobox', {
          name: 'Buscar plaga, enfermedad o desorden'
        }),
        'mil'
      );
      await user.click(
        await screen.findByRole('option', { name: 'Mildiu · Enfermedad' })
      );
    }

    it('saves other fields without sending the untouched list', async () => {
      const user = userEvent.setup();
      const fetchMock = stubRetiredFetch();
      const onSuccess = renderWithRetired();

      await screen.findByText('Retirada');
      await user.type(screen.getByLabelText(/nombre común principal/i), ' x');
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
      expect(requestBodyOf(fetchMock, 'PATCH')).not.toHaveProperty('anomalies');
    });

    it('blocks the save next to the retired anomaly when the list changed', async () => {
      const user = userEvent.setup();
      const fetchMock = stubRetiredFetch();
      renderWithRetired();

      await screen.findByText('Retirada');
      await addMildiu(user);
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      const error = await screen.findByText(
        'Esta anomalía está retirada. Quítala antes de guardar.'
      );
      expect(
        screen.getByRole('button', { name: 'Quitar Oídio' })
      ).toHaveAttribute('aria-describedby', error.id);
      expect(requestBodyOf(fetchMock, 'PATCH')).toBeUndefined();
    });

    it('saves once the retired anomaly is removed', async () => {
      const user = userEvent.setup();
      const fetchMock = stubRetiredFetch();
      const onSuccess = renderWithRetired();

      await screen.findByText('Retirada');
      await addMildiu(user);
      await user.click(screen.getByRole('button', { name: 'Quitar Oídio' }));
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
      expect(requestBodyOf(fetchMock, 'PATCH')?.anomalies).toEqual(['mildiu']);
    });
  });

  describe('anomaly api errors', () => {
    const MILDIU = buildAnomalySummary();
    const OIDIO = buildAnomalySummary({ slug: 'oidio', name: 'Oídio' });

    function stubPatchFailure(status: number, body: unknown) {
      return stubFetchByRequest((url, init) => {
        if (url.includes('/api/v1/anomalies')) {
          return okResponse(anomalySummaryPage([MILDIU, OIDIO]));
        }
        if (init?.method === 'PATCH') return errorResponse(status, body);
        return okResponse(buildPlant({ id: 'p-1' }), { ETag: '"2"' });
      });
    }

    function renderWithTwoAnomalies(onReload = vi.fn()) {
      renderWithProviders(
        <PlantInlineEditForm
          plant={buildPlantWithAnomalies(['mildiu'], { id: 'p-1' })}
          etag='"1"'
          onCancel={vi.fn()}
          onSuccess={vi.fn()}
          onReload={onReload}
        />
      );
      return onReload;
    }

    async function addOidioAndSave(user: ReturnType<typeof userEvent.setup>) {
      await user.type(
        screen.getByRole('combobox', {
          name: 'Buscar plaga, enfermedad o desorden'
        }),
        'oid'
      );
      await user.click(
        await screen.findByRole('option', { name: 'Oídio · Enfermedad' })
      );
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    }

    it('shows a 400 on a single anomaly next to it and in the toast', async () => {
      const user = userEvent.setup();
      stubPatchFailure(400, {
        message: 'Bad Request',
        errors: { 'anomalies.1': 'La anomalía no existe' }
      });
      renderWithTwoAnomalies();

      await addOidioAndSave(user);

      const error = await screen.findByText('La anomalía no existe');
      expect(error).toHaveAttribute('role', 'alert');
      expect(
        screen.getByRole('button', { name: 'Quitar Oídio' })
      ).toHaveAttribute('aria-describedby', error.id);
      const toastRegion = await screen.findByRole('region', {
        name: t('toast.region_label')
      });
      expect(
        within(toastRegion).getByText(t('toast.form_validation_check'))
      ).toBeInTheDocument();
    });

    it('shows the conflict banner and reloads on a 412 with a modified list', async () => {
      const user = userEvent.setup();
      stubPatchFailure(412, { message: 'Precondition Failed' });
      const onReload = renderWithTwoAnomalies();

      await addOidioAndSave(user);

      expect(
        await screen.findByText('Conflicto de edición')
      ).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', { name: 'Recargar datos actuales' })
      );
      expect(onReload).toHaveBeenCalled();
    });
  });

  describe('thermal profile', () => {
    const SWITCH = {
      name: 'Esta planta tiene necesidades de calor registradas'
    };

    function stubThermalFetch() {
      return stubFetchByRequest((url) => {
        if (url.includes('/api/v1/anomalies')) {
          return okResponse(anomalySummaryPage([]));
        }
        return okResponse(buildPlant({ id: 'p-1' }), { ETag: '"2"' });
      });
    }

    function renderThermalEdit(plant: ReturnType<typeof buildPlant>) {
      const onSuccess = vi.fn();
      renderWithProviders(
        <PlantInlineEditForm
          plant={plant}
          etag='"1"'
          onCancel={vi.fn()}
          onSuccess={onSuccess}
          onReload={vi.fn()}
        />
      );
      return onSuccess;
    }

    async function saveAndReadThermal(
      user: ReturnType<typeof userEvent.setup>,
      fetchMock: ReturnType<typeof stubFetchByRequest>,
      onSuccess: ReturnType<typeof vi.fn>
    ) {
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
      await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
      return requestBodyOf(fetchMock, 'PATCH')?.phenology as Record<
        string,
        unknown
      >;
    }

    const withProfile = () =>
      buildPlantWithThermal(
        { upperCutoff: 30, sources: ['Cita A'] },
        { id: 'p-1' }
      );

    it('does not send an untouched profile', async () => {
      const user = userEvent.setup();
      const fetchMock = stubThermalFetch();
      const onSuccess = renderThermalEdit(withProfile());

      const phenology = await saveAndReadThermal(user, fetchMock, onSuccess);

      expect(phenology).not.toHaveProperty('thermal');
    });

    it('sends null for a removed cutoff and removed sources', async () => {
      const user = userEvent.setup();
      const fetchMock = stubThermalFetch();
      const onSuccess = renderThermalEdit(withProfile());

      await user.clear(
        screen.getByRole('spinbutton', {
          name: 'Temperatura máxima útil (°C)'
        })
      );
      await user.click(screen.getByRole('button', { name: 'Quitar fuente 1' }));
      const phenology = await saveAndReadThermal(user, fetchMock, onSuccess);

      expect(phenology.thermal).toEqual({
        baseTemperature: 10,
        milestones: [
          { milestone: 'harvest', targetGdd: 1200, fromEvent: 'transplant' }
        ],
        upperCutoff: null,
        sources: null
      });
    });

    it('sends null when the switch is turned off', async () => {
      const user = userEvent.setup();
      const fetchMock = stubThermalFetch();
      const onSuccess = renderThermalEdit(withProfile());

      await user.click(screen.getByRole('switch', SWITCH));
      const phenology = await saveAndReadThermal(user, fetchMock, onSuccess);

      expect(phenology.thermal).toBeNull();
    });

    it('does not send a profile toggled on and off without a stored one', async () => {
      const user = userEvent.setup();
      const fetchMock = stubThermalFetch();
      const onSuccess = renderThermalEdit(buildPlant({ id: 'p-1' }));

      await user.click(screen.getByRole('switch', SWITCH));
      await user.click(screen.getByRole('switch', SWITCH));
      const phenology = await saveAndReadThermal(user, fetchMock, onSuccess);

      expect(phenology).not.toHaveProperty('thermal');
    });
  });

  describe('thermal api errors', () => {
    it('marks the rejected thermal fields next to each input', async () => {
      const user = userEvent.setup();
      stubFetchByRequest((url, init) => {
        if (url.includes('/api/v1/anomalies')) {
          return okResponse(anomalySummaryPage([]));
        }
        if (init?.method === 'PATCH') {
          return errorResponse(400, {
            message: 'Bad Request',
            errors: {
              'phenology.thermal.milestones.0.targetGdd':
                'Grados-día no válidos',
              'phenology.thermal.upperCutoff': 'Corte no válido',
              'phenology.thermal.sources.2': 'Fuente repetida'
            }
          });
        }
        return okResponse(buildPlant({ id: 'p-1' }), { ETag: '"2"' });
      });
      renderWithProviders(
        <PlantInlineEditForm
          plant={buildPlantWithThermal(
            { upperCutoff: 30, sources: ['A', 'B', 'C'] },
            { id: 'p-1' }
          )}
          etag='"1"'
          onCancel={vi.fn()}
          onSuccess={vi.fn()}
          onReload={vi.fn()}
        />
      );

      const base = screen.getByRole('spinbutton', {
        name: 'Temperatura base (°C)'
      });
      await user.clear(base);
      await user.type(base, '12');
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      const gdd = within(
        screen.getByRole('group', { name: 'Hito 1' })
      ).getByRole('spinbutton', { name: 'Grados-día (°C·día)' });
      await vi.waitFor(() =>
        expect(gdd).toHaveAttribute('aria-invalid', 'true')
      );
      expect(gdd).toHaveAccessibleDescription('Grados-día no válidos');
      expect(
        screen.getByRole('spinbutton', {
          name: 'Temperatura máxima útil (°C)'
        })
      ).toHaveAccessibleDescription('Corte no válido');
      expect(
        screen.getByRole('textbox', { name: 'Fuente 3' })
      ).toHaveAccessibleDescription('Fuente repetida');
    });
  });

  describe('thermal client validation', () => {
    it('focuses the first invalid thermal field after a failed submit', async () => {
      const user = userEvent.setup();
      const fetchMock = stubFetchByRequest((url) => {
        if (url.includes('/api/v1/anomalies')) {
          return okResponse(anomalySummaryPage([]));
        }
        return okResponse(buildPlant({ id: 'p-1' }), { ETag: '"2"' });
      });
      renderWithProviders(
        <PlantInlineEditForm
          plant={buildPlantWithThermal({ upperCutoff: 30 }, { id: 'p-1' })}
          etag='"1"'
          onCancel={vi.fn()}
          onSuccess={vi.fn()}
          onReload={vi.fn()}
        />
      );

      const base = screen.getByRole('spinbutton', {
        name: 'Temperatura base (°C)'
      });
      await user.clear(base);
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      await vi.waitFor(() => expect(base).toHaveFocus());
      expect(base).toHaveAttribute('aria-invalid', 'true');
      expect(requestBodyOf(fetchMock, 'PATCH')).toBeUndefined();
    });
  });
});
