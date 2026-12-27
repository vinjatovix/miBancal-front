import type { Plant, PlantStatus } from './Plant';

export interface PlantSummary {
  readonly id: string;
  readonly identity: Plant['identity'];
  readonly status: PlantStatus;
}
