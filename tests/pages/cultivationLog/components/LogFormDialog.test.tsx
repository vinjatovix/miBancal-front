import { waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FORM_TODAY,
  formMocks,
  optionsOf,
  renderLogForm,
  setUpLogForm
} from './logFormDialogHarness';
import {
  buildLogBed,
  buildLogCropInstance,
  buildLogGardenState
} from '../../../fixtures/cultivationLog/buildLogGarden';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn(),
  getCultivationLogEntry: vi.fn()
}));
vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  searchPlants: vi.fn()
}));

const DETAIL_LABELS = {
  watering: ['Litros (opcional)'],
  fertilization: [
    'Producto del catálogo',
    'Otro producto',
    'Cantidad (opcional)',
    'Concentración (opcional)',
    'Método'
  ],
  pruning: ['Clase (opcional)', 'Intensidad (opcional)'],
  harvest: ['Gramos (opcional)'],
  treatment: [
    'Objetivo',
    'Producto del catálogo',
    'Otro producto',
    'Cantidad (opcional)',
    'Concentración (opcional)',
    'Anomalía (opcional)'
  ],
  recovery: ['Anomalía superada'],
  mulching: ['Material (opcional)'],
  soilPreparation: ['Modo (opcional)']
};

function labelsIn(group: HTMLElement): string[] {
  return Array.from(
    group.querySelectorAll('label:not(.sr-only)'),
    (label) => label.textContent ?? ''
  );
}

beforeEach(() => {
  setUpLogForm();
});

describe('LogFormDialog', () => {
  it('proposes today and the types that can be recorded', () => {
    const { dialog, field } = renderLogForm();

    expect(within(dialog).getByLabelText('Día')).toHaveValue(FORM_TODAY);
    expect(within(dialog).getByLabelText('Día')).toHaveAttribute(
      'max',
      FORM_TODAY
    );
    expect(optionsOf(field('Labor'))).toEqual([
      'Elige una opción',
      'Riego',
      'Abonado',
      'Deshierbe',
      'Cosecha',
      'Preparar la tierra',
      'Acolchado',
      'Entutorado',
      'Poda',
      'Tratamiento',
      'Recuperación'
    ]);
  });

  it.each(Object.entries(DETAIL_LABELS))(
    'shows the details of a %s',
    async (type, labels) => {
      const typeName = {
        watering: 'Riego',
        fertilization: 'Abonado',
        pruning: 'Poda',
        harvest: 'Cosecha',
        treatment: 'Tratamiento',
        recovery: 'Recuperación',
        mulching: 'Acolchado',
        soilPreparation: 'Preparar la tierra'
      }[type];
      const { choose, dialog } = renderLogForm();

      await choose('Labor', typeName ?? '');

      const group = within(dialog).getByRole('group', {
        name: `Detalles de ${typeName?.toLocaleLowerCase('es')}`
      });
      expect(labelsIn(group)).toEqual(labels);
    }
  );

  it.each(['Deshierbe', 'Entutorado'])(
    'shows no group of details for %s',
    async (typeName) => {
      const { choose, dialog, field } = renderLogForm();

      await choose('Labor', typeName);

      expect(field('Labor')).toHaveDisplayValue(typeName);
      expect(
        within(dialog).queryByRole('group', { name: /^Detalles de/ })
      ).not.toBeInTheDocument();
    }
  );

  it('explains what a recovery means only while it is chosen', async () => {
    const { choose, field } = renderLogForm();

    await choose('Labor', 'Recuperación');
    expect(field('Labor')).toHaveAccessibleDescription(
      'La planta o el bancal ha superado una plaga o enfermedad. Sus tratamientos pendientes se descartan.'
    );

    await choose('Labor', 'Riego');
    expect(field('Labor')).not.toHaveAccessibleDescription();
  });

  it('records a mulching with its material', async () => {
    const { choose, save } = renderLogForm();
    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await choose('Labor', 'Acolchado');
    await choose('Material (opcional)', 'Paja');

    await save();

    expect(formMocks.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mulching',
        details: { material: 'straw' }
      })
    );
  });

  it('asks for the species only in the harvest of a bed', async () => {
    const { choose, dialog, user } = renderLogForm();

    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await choose('Labor', 'Cosecha');
    expect(
      within(dialog).getByRole('combobox', { name: 'Especie' })
    ).toBeVisible();

    await user.click(within(dialog).getByRole('radio', { name: 'Un cultivo' }));

    expect(
      within(dialog).queryByRole('combobox', { name: 'Especie' })
    ).not.toBeInTheDocument();
  });

  it('offers exactly the values of the contract', async () => {
    const { choose, field } = renderLogForm();

    await choose('Labor', 'Abonado');
    expect(optionsOf(field('Método'))).toEqual([
      'Elige una opción',
      'Al suelo',
      'Foliar',
      'Con el riego'
    ]);
    expect(optionsOf(field('Unidad de la cantidad'))).toEqual([
      'g',
      'kg',
      'ml',
      'l'
    ]);
    expect(optionsOf(field('Unidad de la concentración'))).toEqual([
      'ml/l',
      'g/l'
    ]);

    await choose('Labor', 'Poda');
    expect(optionsOf(field('Clase (opcional)'))).toEqual([
      'Sin indicar',
      'De formación',
      'De mantenimiento',
      'De rejuvenecimiento'
    ]);
    expect(optionsOf(field('Intensidad (opcional)'))).toEqual([
      'Sin indicar',
      'Baja',
      'Moderada',
      'Alta'
    ]);

    await choose('Labor', 'Tratamiento');
    expect(optionsOf(field('Objetivo'))).toEqual([
      'Elige una opción',
      'Plaga',
      'Hongo',
      'Enfermedad'
    ]);

    await choose('Labor', 'Acolchado');
    expect(optionsOf(field('Material (opcional)'))).toEqual([
      'Sin indicar',
      'Paja',
      'Hojas',
      'Césped cortado',
      'Astillas de madera',
      'Compost',
      'Cartón',
      'Plástico o malla',
      'Otro'
    ]);

    await choose('Labor', 'Preparar la tierra');
    expect(optionsOf(field('Modo (opcional)'))).toEqual([
      'Sin indicar',
      'Cavar',
      'Arar',
      'Pasar el rotovátor',
      'Airear con horca',
      'Rastrillar',
      'Otro'
    ]);
  });

  it('offers every kind of anomaly in a recovery', async () => {
    const { choose, field } = renderLogForm();

    await choose('Labor', 'Recuperación');

    await waitFor(() =>
      expect(optionsOf(field('Anomalía superada'))).toEqual([
        'Elige una opción',
        'Golpe de sol',
        'Mildiu',
        'Pulgón'
      ])
    );
  });

  it('offers only the anomalies that fit the target', async () => {
    const { choose, field } = renderLogForm();
    await choose('Labor', 'Tratamiento');
    await choose('Objetivo', 'Plaga');

    await waitFor(() =>
      expect(optionsOf(field('Anomalía (opcional)'))).toEqual([
        'Elige una opción',
        'Golpe de sol',
        'Pulgón'
      ])
    );
    await choose('Anomalía (opcional)', 'Pulgón');
    await choose('Objetivo', 'Hongo');

    expect(field('Anomalía (opcional)')).toHaveValue('');
    expect(optionsOf(field('Anomalía (opcional)'))).toEqual([
      'Elige una opción',
      'Golpe de sol',
      'Mildiu'
    ]);
  });

  it('shows the errors next to their fields', async () => {
    const { choose, dialog, save, user } = renderLogForm();
    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await choose('Labor', 'Cosecha');
    const day = within(dialog).getByLabelText('Día');
    await user.clear(day);
    await user.type(day, '2026-12-10');

    await save();

    expect(
      within(dialog).getByRole('combobox', { name: 'Especie' })
    ).toHaveAccessibleDescription('Elige la especie que cosechaste.');
    expect(day).toHaveAccessibleDescription('El día no puede ser futuro.');
    expect(formMocks.record).not.toHaveBeenCalled();

    await choose('Labor', 'Abonado');
    await save();

    expect(
      within(dialog).getByRole('combobox', { name: 'Método' })
    ).toHaveAccessibleDescription('Elige un método.');
    expect(
      within(dialog).getByRole('textbox', { name: 'Otro producto' })
    ).toHaveAccessibleDescription(
      'Elige un producto o escribe su nombre. Elige un producto del catálogo o escribe otro.'
    );
  });

  it('replaces the catalog product with a free name', async () => {
    const { choose, dialog, field, user } = renderLogForm();
    await choose('Labor', 'Abonado');
    await waitFor(() =>
      expect(optionsOf(field('Producto del catálogo'))).toContain(
        'Purín de ortiga'
      )
    );
    await choose('Producto del catálogo', 'Purín de ortiga');

    await user.type(
      within(dialog).getByRole('textbox', { name: 'Otro producto' }),
      'Humus'
    );

    expect(field('Producto del catálogo')).toHaveValue('');
  });

  it('updates the active plants when changing the date of a crop set labor', async () => {
    const plantEarly = buildLogCropInstance({
      id: 'crop-early',
      sownAt: '2026-04-01',
      variety: 'Cherry'
    });
    const plantLate = buildLogCropInstance({
      id: 'crop-late',
      sownAt: '2026-05-10',
      variety: 'Cherry'
    });
    const bed = buildLogBed({
      plantInstances: [plantEarly, plantLate]
    });
    const garden = buildLogGardenState({}, { beds: [bed] });
    const { choose, dialog, save, user } = renderLogForm(garden);

    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await user.click(within(dialog).getByRole('radio', { name: 'Un cultivo' }));
    await choose('Cultivo', 'Tomate · Cherry · 2 plantas');
    await choose('Labor', 'Riego');

    const day = within(dialog).getByLabelText('Día');
    await user.clear(day);
    await user.type(day, '2026-05-01');

    await save();

    expect(formMocks.record).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: 'crops',
        date: '2026-05-01',
        plantInstanceIds: ['crop-early']
      })
    );
  });

  it('leaves out a plant that was transplanted into the bed after the chosen day', async () => {
    const plantFromStart = buildLogCropInstance({
      id: 'crop-from-start',
      sownAt: '2026-04-01',
      variety: 'Cherry'
    });
    const plantMovedIn = buildLogCropInstance({
      id: 'crop-moved-in',
      sownAt: '2026-04-01',
      transplantedAt: '2026-05-10',
      variety: 'Cherry'
    });
    const bed = buildLogBed({
      plantInstances: [plantFromStart, plantMovedIn]
    });
    const garden = buildLogGardenState({}, { beds: [bed] });
    const { choose, dialog, save, user } = renderLogForm(garden);

    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await user.click(within(dialog).getByRole('radio', { name: 'Un cultivo' }));
    await choose('Cultivo', 'Tomate · Cherry · 2 plantas');
    await choose('Labor', 'Riego');

    const day = within(dialog).getByLabelText('Día');
    await user.clear(day);
    await user.type(day, '2026-05-01');

    await save();

    expect(formMocks.record).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: 'crops',
        date: '2026-05-01',
        plantInstanceIds: ['crop-from-start']
      })
    );
  });

  it.each([
    'Entrega',
    'Siembra',
    'Aclareo',
    'Repicado',
    'Trasplante desde vivero'
  ])('does not offer to record %s', (typeName) => {
    const { field } = renderLogForm();

    expect(optionsOf(field('Labor'))).toContain('Riego');
    expect(optionsOf(field('Labor'))).not.toContain(typeName);
  });
});
