import type { Anomaly } from '../../../src/types/Anomaly/Anomaly';
import { buildAnomaly } from './buildAnomaly';

export function buildMildiuDeLaVid(overrides: Partial<Anomaly> = {}): Anomaly {
  return buildAnomaly({
    id: 'b1a2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    slug: 'mildiu-de-la-vid',
    name: 'Mildiu de la vid',
    scientificName: 'Plasmopara viticola',
    category: 'disease',
    description:
      'Enfermedad fúngica que afecta a la vid en condiciones de humedad y temperatura templada.',
    riskSeason: {
      months: [4, 5, 6, 7],
      meanTemperature: { min: 10 },
      approximate: true,
      sources: ['Estación de Avisos Agrícolas']
    },
    infectionCriteria: {
      consecutiveDays: 1,
      meanTemperature: { min: 10 },
      minimumPrecipitation: 10,
      approximate: true,
      sources: [
        'Regla de los tres dieces (temperatura media >= 10 °C, brote >= 10 cm, lluvia >= 10 mm)'
      ]
    },
    ...overrides
  });
}

export function buildPestWithRiskSeason(
  overrides: Partial<Anomaly> = {}
): Anomaly {
  return buildAnomaly({
    id: 'c2a3b4c5-d6e7-4b8c-9d0e-1f2a3b4c5d6e',
    slug: 'arana-roja',
    name: 'Araña roja',
    scientificName: 'Tetranychus urticae',
    category: 'pest',
    riskSeason: {
      months: [5, 6, 7, 8, 9],
      meanTemperature: { min: 15, max: 35 }
    },
    ...overrides
  });
}

export function buildDisorderWithoutSeason(
  overrides: Partial<Anomaly> = {}
): Anomaly {
  return buildAnomaly({
    id: 'd3a4b5c6-e7f8-4c9d-0e1f-2a3b4c5d6e7f',
    slug: 'podredumbre-apical',
    name: 'Podredumbre apical',
    category: 'disorder',
    riskSeason: undefined,
    infectionCriteria: undefined,
    ...overrides
  });
}
