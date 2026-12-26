const MAX_FRACTION_DIGITS = 20;

const QUANTITY_FORMAT = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: MAX_FRACTION_DIGITS
});

export function formatQuantity(value: number): string {
  return QUANTITY_FORMAT.format(value);
}
