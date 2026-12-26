interface SharedText {
  readonly value: string;
  readonly isMixed: boolean;
}

export function sharedText(values: readonly (string | null)[]): SharedText {
  const [first = null] = values;
  const isMixed = values.some((value) => value !== first);
  return { value: isMixed ? '' : (first ?? ''), isMixed };
}
