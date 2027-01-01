export interface SharedFlag {
  readonly value: boolean;
  readonly isMixed: boolean;
}

export interface SharedText {
  readonly value: string;
  readonly isMixed: boolean;
}

export function sharedText(values: readonly (string | null)[]): SharedText {
  const [first = null] = values;
  const isMixed = values.some((value) => value !== first);
  return { value: isMixed ? '' : (first ?? ''), isMixed };
}

export function sharedFlag(values: readonly boolean[]): SharedFlag {
  const isEveryOne = values.length > 0 && values.every(Boolean);
  return { value: isEveryOne, isMixed: !isEveryOne && values.some(Boolean) };
}
