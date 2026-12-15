import { describe, expect, it, vi } from 'vitest';

import type { AnomalyFormState } from '../../../../../src/pages/anomalies/components/AnomalyForm/types';
import type { RemedyPurpose } from '../../../../../src/types/Anomaly/Anomaly';
import {
  anomalyToFormState,
  formStateToCreateAnomalyRequest,
  formStateToUpdateAnomalyRequest,
  initialAnomalyFormState
} from '../../../../../src/pages/anomalies/components/AnomalyForm/utils/anomalyFormMappers';
import { normalizeAnomalyApiErrors } from '../../../../../src/pages/anomalies/components/AnomalyForm/utils/anomalyApiErrors';
import { buildAnomaly } from '../../../../fixtures/anomalies/buildAnomaly';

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

describe('anomalyFormMappers', () => {
  describe('initialAnomalyFormState', () => {
    it('initializes resources and remedies as empty arrays and confusedWithInput as empty string', () => {
      const state = initialAnomalyFormState();

      expect(state.images).toEqual([]);
      expect(state.videoResources).toEqual([]);
      expect(state.articleResources).toEqual([]);
      expect(state.remedies).toEqual([]);
      expect(state.confusedWithInput).toBe('');
      expect(state.name).toBe('');
      expect(state.slug).toBe('');
    });
  });

  describe('anomalyToFormState', () => {
    it('maps domain resources and confusedWith to form items and multiline string', () => {
      const anomaly = buildAnomaly({
        resources: [
          {
            type: 'image',
            url: 'https://example.com/pulgon.jpg',
            title: 'Detalle',
            source: 'INIA'
          },
          {
            type: 'video',
            url: 'https://www.youtube.com/watch?v=123',
            title: 'Vídeo'
          },
          {
            type: 'article',
            url: 'https://example.com/art',
            title: 'Artículo'
          }
        ],
        confusedWith: ['pulgon-negro', 'mosca-blanca']
      });

      const state = anomalyToFormState(anomaly);

      expect(state.images).toHaveLength(1);
      expect(state.images[0].url).toBe('https://example.com/pulgon.jpg');
      expect(state.images[0].title).toBe('Detalle');
      expect(state.images[0].source).toBe('INIA');
      expect(state.videoResources).toHaveLength(1);
      expect(state.videoResources[0].url).toBe(
        'https://www.youtube.com/watch?v=123'
      );
      expect(state.articleResources).toHaveLength(1);
      expect(state.articleResources[0].url).toBe('https://example.com/art');
      expect(state.confusedWithInput).toBe('pulgon-negro\nmosca-blanca');
    });

    it('sets empty defaults when resources, confusedWith and remedies are undefined', () => {
      const anomaly = buildAnomaly({
        resources: undefined,
        confusedWith: undefined,
        remedies: undefined
      });

      const state = anomalyToFormState(anomaly);

      expect(state.images).toEqual([]);
      expect(state.videoResources).toEqual([]);
      expect(state.articleResources).toEqual([]);
      expect(state.remedies).toEqual([]);
      expect(state.confusedWithInput).toBe('');
    });

    it('maps remedies from string inputs and embedded remedy summaries', () => {
      const anomaly = buildAnomaly({
        remedies: [
          {
            input: 'caldo-bordeles',
            purposes: ['preventive'],
            resources: [
              {
                type: 'article',
                url: 'https://example.com/caldo',
                title: 'Estudio',
                source: 'INIA'
              }
            ]
          },
          {
            input: {
              id: 'input-2',
              slug: 'jabon-potasico',
              name: 'Jabón potásico',
              category: 'defense'
            },
            purposes: ['curative']
          }
        ]
      });

      const state = anomalyToFormState(anomaly);

      expect(state.remedies).toHaveLength(2);
      expect(state.remedies[0].input).toBe('caldo-bordeles');
      expect(state.remedies[0].purposes).toEqual(['preventive']);
      expect(state.remedies[0].resources).toHaveLength(1);
      expect(state.remedies[0].resources[0].url).toBe(
        'https://example.com/caldo'
      );
      expect(state.remedies[0].resources[0].title).toBe('Estudio');
      expect(state.remedies[0].resources[0].source).toBe('INIA');
      expect(state.remedies[1].input).toBe('jabon-potasico');
      expect(state.remedies[1].purposes).toEqual(['curative']);
      expect(state.remedies[1].resources).toEqual([]);
    });
  });

  describe('formStateToCreateAnomalyRequest', () => {
    it('maps valid resources and confusedWith to creation payload', () => {
      const state = validState({
        images: [
          {
            id: '1',
            url: '  https://example.com/foto.jpg  ',
            title: 'Foto',
            source: 'INIA'
          },
          { id: '2', url: '   ', title: '', source: '' }
        ],
        videoResources: [
          {
            id: '3',
            url: 'https://www.youtube.com/watch?v=v1',
            title: 'Video'
          }
        ],
        articleResources: [
          { id: '4', url: 'https://example.com/doc', title: '' }
        ],
        confusedWithInput: '  pulgon-negro \n\n mosca-blanca \n pulgon-negro '
      });

      const request = formStateToCreateAnomalyRequest(state, 'fixed-id');

      expect(request.resources).toEqual([
        {
          type: 'image',
          url: 'https://example.com/foto.jpg',
          title: 'Foto',
          source: 'INIA'
        },
        {
          type: 'video',
          url: 'https://www.youtube.com/watch?v=v1',
          title: 'Video'
        },
        {
          type: 'article',
          url: 'https://example.com/doc'
        }
      ]);
      expect(request.confusedWith).toEqual(['pulgon-negro', 'mosca-blanca']);
    });

    it('omits resources and confusedWith when none are provided', () => {
      const state = validState();

      const request = formStateToCreateAnomalyRequest(state, 'fixed-id');

      expect(request).not.toHaveProperty('resources');
      expect(request).not.toHaveProperty('confusedWith');
      expect(request).not.toHaveProperty('remedies');
    });

    it('maps remedies to creation payload when remedies are provided', () => {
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
                url: 'https://example.com/art',
                title: 'Fuente',
                source: 'Org'
              },
              {
                id: 'res-2',
                type: 'image',
                url: '   ',
                title: '',
                source: ''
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

      const request = formStateToCreateAnomalyRequest(state, 'fixed-id');

      expect(request.remedies).toEqual([
        {
          input: 'caldo-bordeles',
          purposes: ['preventive'],
          resources: [
            {
              type: 'article',
              url: 'https://example.com/art',
              title: 'Fuente',
              source: 'Org'
            }
          ]
        },
        {
          input: 'jabon-potasico',
          purposes: ['curative']
        }
      ]);
    });

    it('generates random UUID when id is not provided', () => {
      vi.spyOn(crypto, 'randomUUID').mockReturnValue(
        '22222222-2222-4222-8222-222222222222'
      );
      const state = validState();

      const request = formStateToCreateAnomalyRequest(state);

      expect(request.id).toBe('22222222-2222-4222-8222-222222222222');
    });
  });

  describe('formStateToUpdateAnomalyRequest', () => {
    it('returns empty object when no changes are present', () => {
      const initial = anomalyToFormState(
        buildAnomaly({
          resources: [
            {
              type: 'image',
              url: 'https://example.com/foto.jpg',
              title: 'Foto'
            }
          ],
          confusedWith: ['pulgon-negro']
        })
      );

      const patch = formStateToUpdateAnomalyRequest({ ...initial }, initial);

      expect(patch).toEqual({});
    });

    it('sends updated resources and confusedWith when modified', () => {
      const initial = anomalyToFormState(buildAnomaly());
      const state = {
        ...initial,
        images: [
          {
            id: '1',
            url: 'https://example.com/nueva-foto.jpg',
            title: 'Nueva',
            source: ''
          }
        ],
        confusedWithInput: 'cochinilla-algodonosa'
      };

      const patch = formStateToUpdateAnomalyRequest(state, initial);

      expect(patch.resources).toEqual([
        {
          type: 'image',
          url: 'https://example.com/nueva-foto.jpg',
          title: 'Nueva'
        }
      ]);
      expect(patch.confusedWith).toEqual(['cochinilla-algodonosa']);
    });

    it('sends null for resources and confusedWith when lists are completely cleared', () => {
      const initial = anomalyToFormState(
        buildAnomaly({
          resources: [
            {
              type: 'image',
              url: 'https://example.com/foto.jpg'
            }
          ],
          confusedWith: ['pulgon-negro']
        })
      );
      const state = {
        ...initial,
        images: [],
        videoResources: [],
        articleResources: [],
        confusedWithInput: ''
      };

      const patch = formStateToUpdateAnomalyRequest(state, initial);

      expect(patch.resources).toBeNull();
      expect(patch.confusedWith).toBeNull();
    });

    it('omits remedies when remedy list is unchanged', () => {
      const initial = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: ['preventive'],
            resources: []
          }
        ]
      });
      const state = { ...initial };

      const patch = formStateToUpdateAnomalyRequest(state, initial);

      expect(patch).not.toHaveProperty('remedies');
    });

    it('sends null for remedies when existing remedies are completely cleared', () => {
      const initial = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: ['preventive'],
            resources: []
          }
        ]
      });
      const state = {
        ...initial,
        remedies: []
      };

      const patch = formStateToUpdateAnomalyRequest(state, initial);

      expect(patch.remedies).toBeNull();
    });

    it('sends updated remedies array when remedy priority order changes', () => {
      const initial = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: ['preventive'],
            resources: []
          },
          {
            id: 'r-2',
            input: 'jabon-potasico',
            purposes: ['curative'],
            resources: []
          }
        ]
      });
      const state = {
        ...initial,
        remedies: [initial.remedies[1], initial.remedies[0]]
      };

      const patch = formStateToUpdateAnomalyRequest(state, initial);

      expect(patch.remedies).toEqual([
        { input: 'jabon-potasico', purposes: ['curative'] },
        { input: 'caldo-bordeles', purposes: ['preventive'] }
      ]);
    });

    it('sends updated remedies array when purposes or resources change', () => {
      const initial = validState({
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: ['preventive'],
            resources: []
          }
        ]
      });
      const state = {
        ...initial,
        remedies: [
          {
            id: 'r-1',
            input: 'caldo-bordeles',
            purposes: ['preventive', 'curative'] as RemedyPurpose[],
            resources: [
              {
                id: 'res-1',
                type: 'article' as const,
                url: 'https://example.com/art',
                title: 'Estudio',
                source: 'INIA'
              }
            ]
          }
        ]
      };

      const patch = formStateToUpdateAnomalyRequest(state, initial);

      expect(patch.remedies).toEqual([
        {
          input: 'caldo-bordeles',
          purposes: ['preventive', 'curative'],
          resources: [
            {
              type: 'article',
              url: 'https://example.com/art',
              title: 'Estudio',
              source: 'INIA'
            }
          ]
        }
      ]);
    });
  });

  describe('normalizeAnomalyApiErrors', () => {
    it('maps field errors and groups unmapped errors', () => {
      const { fieldErrors, unmappedErrors } = normalizeAnomalyApiErrors({
        name: 'requerido',
        'resources[0].url': 'url invalida',
        confusedWith: 'slug repetido',
        unknownKey: 'error general'
      });

      expect(fieldErrors).toEqual({
        name: 'requerido',
        resources: 'url invalida',
        confusedWith: 'slug repetido'
      });
      expect(unmappedErrors).toEqual(['error general']);
    });

    it('maps remedies error as known field error', () => {
      const { fieldErrors } = normalizeAnomalyApiErrors({
        remedies: 'Insumo inactivo'
      });

      expect(fieldErrors).toEqual({
        remedies: 'Insumo inactivo'
      });
    });
  });
});
