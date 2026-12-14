import { describe, expect, it } from 'vitest';

import {
  buildSeedLotMutationPayload,
  initialSeedLotFormValues,
  validateSeedLotForm,
  type SeedLotFormValues
} from '../../../../src/pages/seeds/utils/seedLotForm';
import type {
  CreateSeedLot,
  UpdateSeedLot
} from '../../../../src/types/SeedLot/SeedLot';
import {
  buildSeedLot,
  SEED_LOT_PLANT_ID
} from '../../../fixtures/seedLots/buildSeedLot';

const validBaseValues: SeedLotFormValues = {
  plantId: SEED_LOT_PLANT_ID,
  origin: 'purchased',
  variety: 'Maravilla',
  supplier: 'Vivero del barrio',
  season: '2026',
  notes: 'Notas de prueba',
  purchasedAt: '2026-02-14',
  harvestedAt: '',
  expiresAt: '2028-12-31'
};

describe('validateSeedLotForm', () => {
  it('passes for valid create values', () => {
    const errors = validateSeedLotForm(validBaseValues, false);

    expect(errors).toEqual({});
  });

  it('requires plantId on create', () => {
    const errors = validateSeedLotForm(
      { ...validBaseValues, plantId: '' },
      false
    );

    expect(errors.plantId).toBeDefined();
  });

  it('does not require plantId on edit', () => {
    const errors = validateSeedLotForm(
      { ...validBaseValues, plantId: '' },
      true
    );

    expect(errors.plantId).toBeUndefined();
  });

  it('rejects variety exceeding 100 characters', () => {
    const longVariety = 'a'.repeat(101);

    const errors = validateSeedLotForm(
      { ...validBaseValues, variety: longVariety },
      false
    );

    expect(errors.variety).toBeDefined();
  });

  it('accepts variety of exactly 100 characters', () => {
    const exactVariety = 'a'.repeat(100);

    const errors = validateSeedLotForm(
      { ...validBaseValues, variety: exactVariety },
      false
    );

    expect(errors.variety).toBeUndefined();
  });

  it('rejects supplier exceeding 100 characters', () => {
    const longSupplier = 'a'.repeat(101);

    const errors = validateSeedLotForm(
      { ...validBaseValues, supplier: longSupplier },
      false
    );

    expect(errors.supplier).toBeDefined();
  });

  it('accepts supplier of exactly 100 characters', () => {
    const exactSupplier = 'a'.repeat(100);

    const errors = validateSeedLotForm(
      { ...validBaseValues, supplier: exactSupplier },
      false
    );

    expect(errors.supplier).toBeUndefined();
  });

  it('rejects season exceeding 50 characters', () => {
    const longSeason = 'a'.repeat(51);

    const errors = validateSeedLotForm(
      { ...validBaseValues, season: longSeason },
      false
    );

    expect(errors.season).toBeDefined();
  });

  it('accepts season of exactly 50 characters', () => {
    const exactSeason = 'a'.repeat(50);

    const errors = validateSeedLotForm(
      { ...validBaseValues, season: exactSeason },
      false
    );

    expect(errors.season).toBeUndefined();
  });

  it('rejects notes exceeding 1000 characters', () => {
    const longNotes = 'a'.repeat(1001);

    const errors = validateSeedLotForm(
      { ...validBaseValues, notes: longNotes },
      false
    );

    expect(errors.notes).toBeDefined();
  });

  it('accepts notes of exactly 1000 characters', () => {
    const exactNotes = 'a'.repeat(1000);

    const errors = validateSeedLotForm(
      { ...validBaseValues, notes: exactNotes },
      false
    );

    expect(errors.notes).toBeUndefined();
  });

  it.each(['purchasedAt', 'harvestedAt', 'expiresAt'] as const)(
    'rejects invalid date format for %s',
    (field) => {
      const errors = validateSeedLotForm(
        { ...validBaseValues, [field]: 'invalid-date' },
        false
      );

      expect(errors[field]).toBeDefined();
    }
  );

  it.each(['purchasedAt', 'harvestedAt', 'expiresAt'] as const)(
    'accepts valid calendar date for %s',
    (field) => {
      const errors = validateSeedLotForm(
        { ...validBaseValues, [field]: '2026-05-20' },
        false
      );

      expect(errors[field]).toBeUndefined();
    }
  );
});

describe('buildSeedLotMutationPayload for create', () => {
  it('omits empty optional fields when creating', () => {
    const values: SeedLotFormValues = {
      plantId: SEED_LOT_PLANT_ID,
      origin: 'own',
      variety: '  ',
      supplier: '',
      season: '',
      notes: '',
      purchasedAt: '',
      harvestedAt: '',
      expiresAt: ''
    };

    const payload = buildSeedLotMutationPayload(values) as CreateSeedLot;

    expect(payload.plantId).toBe(SEED_LOT_PLANT_ID);
    expect(payload.origin).toBe('own');
    expect(payload.id).toBeDefined();
    expect(payload).not.toHaveProperty('variety');
    expect(payload).not.toHaveProperty('supplier');
    expect(payload).not.toHaveProperty('season');
    expect(payload).not.toHaveProperty('notes');
    expect(payload).not.toHaveProperty('purchasedAt');
    expect(payload).not.toHaveProperty('harvestedAt');
    expect(payload).not.toHaveProperty('expiresAt');
  });

  it('trims and includes present optional fields when creating', () => {
    const values: SeedLotFormValues = {
      ...validBaseValues,
      variety: '  Reina de mayo  ',
      notes: '  Guardar en seco  '
    };

    const payload = buildSeedLotMutationPayload(values) as CreateSeedLot;

    expect(payload.variety).toBe('Reina de mayo');
    expect(payload.notes).toBe('Guardar en seco');
    expect(payload.supplier).toBe('Vivero del barrio');
    expect(payload.purchasedAt).toBe('2026-02-14');
    expect(payload.expiresAt).toBe('2028-12-31');
    expect(payload).not.toHaveProperty('harvestedAt');
  });
});

describe('buildSeedLotMutationPayload for edit', () => {
  it('never sends plantId when editing', () => {
    const initialLot = buildSeedLot();
    const values: SeedLotFormValues = {
      ...initialSeedLotFormValues(initialLot),
      plantId: 'other-plant-id',
      variety: 'Cambio de variedad'
    };

    const payload = buildSeedLotMutationPayload(
      values,
      initialLot
    ) as UpdateSeedLot;

    expect(payload).not.toHaveProperty('plantId');
  });

  it('returns empty object when no fields have changed', () => {
    const initialLot = buildSeedLot();
    const values = initialSeedLotFormValues(initialLot);

    const payload = buildSeedLotMutationPayload(values, initialLot);

    expect(payload).toEqual({});
  });

  it('sends only changed fields', () => {
    const initialLot = buildSeedLot({ variety: 'Antes', season: '2025' });
    const values: SeedLotFormValues = {
      ...initialSeedLotFormValues(initialLot),
      variety: 'Despues'
    };

    const payload = buildSeedLotMutationPayload(
      values,
      initialLot
    ) as UpdateSeedLot;

    expect(payload).toEqual({ variety: 'Despues' });
  });

  it('sends null when an optional field is cleared', () => {
    const initialLot = buildSeedLot({
      supplier: 'Proveedor viejo',
      notes: 'Notas'
    });
    const values: SeedLotFormValues = {
      ...initialSeedLotFormValues(initialLot),
      supplier: '',
      notes: '   '
    };

    const payload = buildSeedLotMutationPayload(
      values,
      initialLot
    ) as UpdateSeedLot;

    expect(payload).toEqual({
      supplier: null,
      notes: null
    });
  });

  it('does not send null for an optional field that was already empty', () => {
    const initialLot = buildSeedLot({ notes: undefined, season: undefined });
    const values: SeedLotFormValues = {
      ...initialSeedLotFormValues(initialLot),
      variety: 'Nueva'
    };

    const payload = buildSeedLotMutationPayload(
      values,
      initialLot
    ) as UpdateSeedLot;

    expect(payload).toEqual({ variety: 'Nueva' });
    expect(payload).not.toHaveProperty('notes');
    expect(payload).not.toHaveProperty('season');
  });

  it('sends updated origin when origin changes', () => {
    const initialLot = buildSeedLot({ origin: 'purchased' });
    const values: SeedLotFormValues = {
      ...initialSeedLotFormValues(initialLot),
      origin: 'own'
    };

    const payload = buildSeedLotMutationPayload(
      values,
      initialLot
    ) as UpdateSeedLot;

    expect(payload).toEqual({ origin: 'own' });
  });
});
