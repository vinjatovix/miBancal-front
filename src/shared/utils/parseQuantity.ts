export type QuantityError = 'invalidQuantity' | 'thousandsSeparator';

export type ParsedQuantity =
  | { readonly status: 'absent' }
  | { readonly status: 'valid'; readonly value: number }
  | { readonly status: 'invalid'; readonly error: QuantityError };

const THOUSANDS_PATTERN = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/;
const DECIMAL_PATTERN = /^\d+([.,]\d+)?$/;

export function parseQuantity(text: string): ParsedQuantity {
  const trimmed = text.trim();
  if (trimmed === '') return { status: 'absent' };
  if (THOUSANDS_PATTERN.test(trimmed)) {
    return { status: 'invalid', error: 'thousandsSeparator' };
  }
  const value = DECIMAL_PATTERN.test(trimmed)
    ? Number(trimmed.replace(',', '.'))
    : Number.NaN;
  return Number.isFinite(value) && value > 0
    ? { status: 'valid', value }
    : { status: 'invalid', error: 'invalidQuantity' };
}
