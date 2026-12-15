const DECIMAL_FORMAT = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
  useGrouping: 'always'
});

export function formatDecimal(value: number): string {
  return DECIMAL_FORMAT.format(value);
}
