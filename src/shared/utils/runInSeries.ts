export function runInSeries<T>(
  items: Iterable<T>,
  run: (item: T) => Promise<void>
): Promise<void> {
  return Array.from(items).reduce<Promise<void>>(
    (previous, item) => previous.then(() => run(item)),
    Promise.resolve()
  );
}
