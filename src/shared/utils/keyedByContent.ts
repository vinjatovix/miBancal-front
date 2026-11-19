export interface KeyedItem<T> {
  readonly key: string;
  readonly item: T;
}

export function keyedByContent<T>(
  items: readonly T[],
  signatureOf: (item: T) => string = (item) => JSON.stringify(item)
): readonly KeyedItem<T>[] {
  const occurrences = new Map<string, number>();
  return items.map((item) => {
    const signature = signatureOf(item);
    const occurrence = occurrences.get(signature) ?? 0;
    occurrences.set(signature, occurrence + 1);
    return { key: `${signature}#${occurrence}`, item };
  });
}
