const CM_PER_METER = 100;
const CM2_PER_SQUARE_METER = 10_000;

const METERS_FORMAT = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function formatMeters(valueCm: number): string {
  return `${METERS_FORMAT.format(valueCm / CM_PER_METER)} m`;
}

export function formatSquareMeters(valueCm2: number): string {
  return `${METERS_FORMAT.format(valueCm2 / CM2_PER_SQUARE_METER)} m²`;
}
