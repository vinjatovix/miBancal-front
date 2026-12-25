type SharedValue<T> =
  { readonly isMixed: true } | { readonly isMixed: false; readonly value: T };

export function sharedValue<T>(values: readonly T[]): SharedValue<T> | null {
  if (values.length === 0) return null;
  const [value] = values;
  return values.every((candidate) => candidate === value)
    ? { isMixed: false, value }
    : { isMixed: true };
}
