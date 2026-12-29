export interface DateRangeValue {
  readonly from?: string;
  readonly to?: string;
}

export type DateRangeCheck = { ok: true } | { ok: false; field: 'from' };

export function validateDateRange(from?: string, to?: string): DateRangeCheck {
  if (from === undefined || to === undefined || from <= to) return { ok: true };
  return { ok: false, field: 'from' };
}
