import type { PlantFamilyRef } from '../FamilySummary';

export interface PlantLayoutInfo {
  readonly id: string;
  readonly identity: {
    readonly name: { readonly primary: string };
    readonly scientificName?: string;
    readonly genus?: string;
    readonly family?: PlantFamilyRef;
  };
  readonly traits: { readonly spacingCm?: { readonly min?: number } };
}
