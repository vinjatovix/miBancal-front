export const RECORD_TYPES = {
  plant: 'plant',
  family: 'family',
  anomaly: 'anomaly',
  gardenInput: 'gardenInput'
} as const;

export type RecordType = (typeof RECORD_TYPES)[keyof typeof RECORD_TYPES];

interface PlantAddress {
  readonly id: string;
  readonly slug?: string | null;
}

export function plantPath(plant: PlantAddress): string {
  return `/plants/${encodeURIComponent(plant.slug || plant.id)}`;
}

export function familyPath(slug: string): string {
  return `/families/${encodeURIComponent(slug)}`;
}

export function anomalyPath(slug: string): string {
  return `/anomalies/${encodeURIComponent(slug)}`;
}

export function gardenInputPath(slug: string): string {
  return `/garden-inputs/${encodeURIComponent(slug)}`;
}
