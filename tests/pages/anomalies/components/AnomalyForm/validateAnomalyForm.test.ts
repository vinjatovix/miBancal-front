import { describe, expect, it } from 'vitest';

import type { AnomalyFormState } from '../../../../../src/pages/anomalies/components/AnomalyForm/types';
import { initialAnomalyFormState } from '../../../../../src/pages/anomalies/components/AnomalyForm/utils/anomalyFormMappers';
import { validateAnomalyForm } from '../../../../../src/pages/anomalies/components/AnomalyForm/utils/validateAnomalyForm';

function validState(
  overrides: Partial<AnomalyFormState> = {}
): AnomalyFormState {
  return {
    ...initialAnomalyFormState(),
    slug: 'pulgon-verde',
    name: 'Pulgón verde',
    category: 'pest',
    ...overrides
  };
}

describe('validateAnomalyForm', () => {
  it('accepts valid state with only required fields in create mode', () => {
    const errors = validateAnomalyForm(validState(), 'create');

    expect(errors).toEqual({});
  });

  it('requires slug, name, and category on create', () => {
    const errors = validateAnomalyForm(initialAnomalyFormState(), 'create');

    expect(Object.keys(errors).sort()).toEqual(['category', 'name', 'slug']);
  });

  it.each(['Pulgón', 'a--b', '-a', 'a-', 'a b', 'a'.repeat(121)])(
    'rejects invalid slug format or length: %s',
    (slug) => {
      const errors = validateAnomalyForm(validState({ slug }), 'create');

      expect(errors.slug).toBe(
        'Usa solo letras minúsculas, números y guiones. Máximo 120 caracteres.'
      );
    }
  );

  it('accepts a valid slug of 120 characters', () => {
    const errors = validateAnomalyForm(
      validState({ slug: 'a'.repeat(120) }),
      'create'
    );

    expect(errors.slug).toBeUndefined();
  });

  it('does not validate slug in edit mode because it is immutable', () => {
    const errors = validateAnomalyForm(
      validState({ slug: 'Invalid Slug!' }),
      'edit'
    );

    expect(errors.slug).toBeUndefined();
  });

  it('rejects blank name or name longer than 200 characters', () => {
    const blankErrors = validateAnomalyForm(
      validState({ name: '   ' }),
      'edit'
    );
    const longErrors = validateAnomalyForm(
      validState({ name: 'x'.repeat(201) }),
      'edit'
    );

    expect(blankErrors.name).toBe('Este campo es obligatorio.');
    expect(longErrors.name).toBe('Máximo 200 caracteres.');
  });

  it('rejects an invalid category value', () => {
    const errors = validateAnomalyForm(
      validState({ category: 'unknown' as never }),
      'edit'
    );

    expect(errors.category).toBe('Selecciona una categoría válida.');
  });

  it('rejects weed as a category value', () => {
    const errors = validateAnomalyForm(
      validState({ category: 'weed' as never }),
      'edit'
    );

    expect(errors.category).toBe('Selecciona una categoría válida.');
  });

  it('validates scientificName max 200 and description max 2000', () => {
    const errors = validateAnomalyForm(
      validState({
        scientificName: 'x'.repeat(201),
        description: 'x'.repeat(2001)
      }),
      'edit'
    );

    expect(errors.scientificName).toBe('Máximo 200 caracteres.');
    expect(errors.description).toBe('Máximo 2000 caracteres.');
  });

  it('validates that each text list line is under 2000 characters', () => {
    const errors = validateAnomalyForm(
      validState({
        symptoms: `ok\n${'x'.repeat(2001)}`
      }),
      'edit'
    );

    expect(errors.symptoms).toBe(
      'Cada línea admite como máximo 2000 caracteres.'
    );
  });

  it('rejects invalid resource URL format', () => {
    const state = validState({
      images: [
        {
          id: '1',
          url: 'ftp://invalid-scheme.com/foto.jpg',
          title: '',
          source: ''
        }
      ]
    });

    const errors = validateAnomalyForm(state, 'edit');

    expect(errors.resources).toBe(
      'La URL del recurso debe comenzar por http:// o https:// y tener como máximo 2048 caracteres.'
    );
  });

  it('rejects resource URL longer than 2048 characters', () => {
    const state = validState({
      videoResources: [
        {
          id: '1',
          url: `https://example.com/${'a'.repeat(2040)}`,
          title: ''
        }
      ]
    });

    const errors = validateAnomalyForm(state, 'edit');

    expect(errors.resources).toBe(
      'La URL del recurso debe comenzar por http:// o https:// y tener como máximo 2048 caracteres.'
    );
  });

  it('rejects when total resources exceeds 200 items', () => {
    const images = Array.from({ length: 201 }, (_, i) => ({
      id: `${i}`,
      url: `https://example.com/${i}.jpg`,
      title: '',
      source: ''
    }));
    const state = validState({ images });

    const errors = validateAnomalyForm(state, 'edit');

    expect(errors.resources).toBe(
      'No se pueden añadir más de 200 recursos en total.'
    );
  });

  it('rejects confusedWith containing invalid slug syntax', () => {
    const state = validState({
      confusedWithInput: 'pulgon-negro\nInvalid Slug!'
    });

    const errors = validateAnomalyForm(state, 'edit');

    expect(errors.confusedWith).toBe(
      'Cada identificador usa minúsculas, números y guiones. Máximo 120 caracteres.'
    );
  });

  it('rejects confusedWith referencing current anomaly slug', () => {
    const state = validState({
      slug: 'pulgon-verde',
      confusedWithInput: 'pulgon-verde\nmosca-blanca'
    });

    const errors = validateAnomalyForm(state, 'create');

    expect(errors.confusedWith).toBe(
      'La anomalía no puede confundirse consigo misma.'
    );
  });

  it('rejects when confusedWith has more than 200 unique slugs', () => {
    const slugs = Array.from({ length: 201 }, (_, i) => `slug-${i}`).join('\n');
    const state = validState({ confusedWithInput: slugs });

    const errors = validateAnomalyForm(state, 'edit');

    expect(errors.confusedWith).toBe(
      'No se pueden añadir más de 200 identificadores.'
    );
  });

  describe('remedies validation', () => {
    it('accepts valid remedies with active slugs and valid sources', () => {
      const activeSlugs = new Set(['caldo-bordeles', 'jabon-potasico']);
      const state = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: ['preventive'],
            resources: [
              {
                id: 'res-1',
                type: 'article',
                url: 'https://example.com/caldo',
                title: 'Estudio de eficacia',
                source: 'INIA'
              }
            ]
          },
          {
            id: 'r-2',
            input: 'jabon-potasico',
            purposes: ['curative'],
            resources: []
          }
        ]
      });

      const errors = validateAnomalyForm(state, 'edit', activeSlugs);

      expect(errors.remedies).toBeUndefined();
    });

    it('rejects when remedies list exceeds 200 items', () => {
      const remedies = Array.from({ length: 201 }, (_, i) => ({
        id: `r-${i}`,
        input: `insumo-${i}`,
        purposes: [],
        resources: []
      }));
      const state = validState({ remedies });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.remedies).toBe('No se pueden añadir más de 200 remedios.');
    });

    it('rejects duplicate remedy input slugs', () => {
      const state = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: ['preventive'],
            resources: []
          },
          {
            id: 'r-2',
            input: 'caldo-bordeles',
            purposes: ['curative'],
            resources: []
          }
        ]
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.remedies).toBe(
        'El insumo ya está vinculado a esta anomalía.'
      );
    });

    it('rejects remedy when input slug is not in activeInputSlugs set', () => {
      const activeSlugs = new Set(['caldo-bordeles']);
      const state = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: [],
            resources: []
          },
          {
            id: 'r-2',
            input: 'insumo-inactivo',
            purposes: [],
            resources: []
          }
        ]
      });

      const errors = validateAnomalyForm(state, 'edit', activeSlugs);

      expect(errors.remedies).toBe(
        'Debes retirar los remedios inactivos antes de guardar.'
      );
    });

    it.each([
      '',
      '   ',
      'ftp://example.com/source',
      'javascript:alert(1)',
      `https://example.com/${'x'.repeat(2048)}`
    ])('rejects invalid remedy resource URL: %s', (url) => {
      const state = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: [],
            resources: [
              {
                id: 'res-1',
                type: 'article',
                url,
                title: '',
                source: ''
              }
            ]
          }
        ]
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.remedies).toBe(
        'La URL de la fuente debe comenzar por http:// o https:// y tener como máximo 2048 caracteres.'
      );
    });

    it('rejects remedy resource when title exceeds 200 characters', () => {
      const state = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: [],
            resources: [
              {
                id: 'res-1',
                type: 'article',
                url: 'https://example.com/art',
                title: 't'.repeat(201),
                source: ''
              }
            ]
          }
        ]
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.remedies).toBe(
        'El título de la fuente no puede superar los 200 caracteres.'
      );
    });

    it('rejects remedy resource when source entity exceeds 200 characters', () => {
      const state = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: [],
            resources: [
              {
                id: 'res-1',
                type: 'article',
                url: 'https://example.com/art',
                title: 'Estudio',
                source: 's'.repeat(201)
              }
            ]
          }
        ]
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.remedies).toBe(
        'El organismo de la fuente no puede superar los 200 caracteres.'
      );
    });
  });

  describe('riskSeason and infectionCriteria validation', () => {
    it('accepts valid riskSeason and infectionCriteria for disease', () => {
      const state = validState({
        category: 'disease',
        hasRiskSeason: true,
        riskSeasonMonths: [4, 5, 6],
        riskSeasonTempMin: '10',
        hasInfectionCriteria: true,
        infectionConsecutiveDays: '1',
        infectionMinPrecipitation: '10',
        infectionMinTemp: '10'
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors).toEqual({});
    });

    it('rejects empty months when risk season is active', () => {
      const state = validState({
        hasRiskSeason: true,
        riskSeasonMonths: [],
        riskSeasonTempMin: '10'
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.riskSeasonMonths).toBe(
        'Selecciona al menos un mes de actividad.'
      );
    });

    it('rejects empty mean temperature band when risk season is active', () => {
      const state = validState({
        hasRiskSeason: true,
        riskSeasonMonths: [5],
        riskSeasonTempMin: '',
        riskSeasonTempMax: ''
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.riskSeasonMeanTemperature).toBe(
        'Indica al menos una temperatura media mínima o máxima.'
      );
    });

    it.each([
      ['below range', '-6', '10', 'riskSeasonTempMin'],
      ['above range', '10', '51', 'riskSeasonTempMax']
    ] as const)(
      'rejects temperature out of -5..50 range: %s',
      (_, min, max, expectedField) => {
        const state = validState({
          hasRiskSeason: true,
          riskSeasonMonths: [5],
          riskSeasonTempMin: min,
          riskSeasonTempMax: max
        });

        const errors = validateAnomalyForm(state, 'edit');

        expect(errors[expectedField]).toBe(
          'La temperatura debe estar entre -5 y 50 °C.'
        );
      }
    );

    it('rejects inverted temperature range where min >= max', () => {
      const state = validState({
        hasRiskSeason: true,
        riskSeasonMonths: [5],
        riskSeasonTempMin: '25',
        riskSeasonTempMax: '20'
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.riskSeasonTempMax).toBe(
        'La temperatura mínima debe ser menor que la máxima.'
      );
    });

    it.each([
      ['pest with risk season', 'pest', true],
      ['disease without risk season', 'disease', false]
    ] as const)(
      'rejects infection criteria for %s',
      (_, category, hasRiskSeason) => {
        const state = validState({
          category,
          hasRiskSeason,
          riskSeasonMonths: hasRiskSeason ? [5] : [],
          riskSeasonTempMin: hasRiskSeason ? '10' : '',
          hasInfectionCriteria: true
        });

        const errors = validateAnomalyForm(state, 'edit');

        expect(errors.infectionCriteria).toBe(
          'Solo para enfermedades con temporada de riesgo.'
        );
      }
    );

    it.each(['0', '4', '1.5', 'abc'])(
      'rejects invalid consecutive days: %s',
      (days) => {
        const state = validState({
          category: 'disease',
          hasRiskSeason: true,
          riskSeasonMonths: [5],
          riskSeasonTempMin: '10',
          hasInfectionCriteria: true,
          infectionConsecutiveDays: days,
          infectionMinTemp: '10',
          infectionHumidHours: '12'
        });

        const errors = validateAnomalyForm(state, 'edit');

        expect(errors.infectionConsecutiveDays).toBe(
          'Los días consecutivos deben ser entre 1 y 3.'
        );
      }
    );

    it('rejects infection criteria without thermal conditions', () => {
      const state = validState({
        category: 'disease',
        hasRiskSeason: true,
        riskSeasonMonths: [5],
        riskSeasonTempMin: '10',
        hasInfectionCriteria: true,
        infectionConsecutiveDays: '1',
        infectionMinTemp: '',
        infectionMeanTempMin: '',
        infectionMeanTempMax: '',
        infectionHumidHours: '12'
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.infectionThermal).toBe(
        'Indica al menos una temperatura mínima o media.'
      );
    });

    it('rejects infection criteria without moisture conditions', () => {
      const state = validState({
        category: 'disease',
        hasRiskSeason: true,
        riskSeasonMonths: [5],
        riskSeasonTempMin: '10',
        hasInfectionCriteria: true,
        infectionConsecutiveDays: '1',
        infectionMinTemp: '10',
        infectionHumidHours: '',
        infectionMinPrecipitation: ''
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.infectionMoisture).toBe(
        'Indica al menos un requisito de humedad (horas o lluvia).'
      );
    });

    it.each(['0', '25', '12.5'])('rejects invalid humid hours: %s', (hours) => {
      const state = validState({
        category: 'disease',
        hasRiskSeason: true,
        riskSeasonMonths: [5],
        riskSeasonTempMin: '10',
        hasInfectionCriteria: true,
        infectionConsecutiveDays: '1',
        infectionMinTemp: '10',
        infectionHumidHours: hours
      });

      const errors = validateAnomalyForm(state, 'edit');

      expect(errors.infectionHumidHours).toBe(
        'Las horas de humedad deben ser un número entero entre 1 y 24.'
      );
    });

    it.each(['0', '-5', '101'])(
      'rejects invalid minimum precipitation: %s',
      (precip) => {
        const state = validState({
          category: 'disease',
          hasRiskSeason: true,
          riskSeasonMonths: [5],
          riskSeasonTempMin: '10',
          hasInfectionCriteria: true,
          infectionConsecutiveDays: '1',
          infectionMinTemp: '10',
          infectionMinPrecipitation: precip
        });

        const errors = validateAnomalyForm(state, 'edit');

        expect(errors.infectionMinPrecipitation).toBe(
          'La precipitación debe ser mayor que 0 y menor o igual a 100 mm.'
        );
      }
    );
  });
});
