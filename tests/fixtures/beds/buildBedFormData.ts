import type { BedFormData } from '../../../src/pages/beds/utils/validateBedForm';

export function buildBedFormData(
  overrides: Partial<BedFormData> = {}
): BedFormData {
  return {
    name: 'Bancal Tomates',
    shapeKind: 'rectangle',
    width: '120',
    height: '240',
    diameter: '',
    depth: '30',
    locationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    bedType: '',
    environment: '',
    ...overrides
  };
}
