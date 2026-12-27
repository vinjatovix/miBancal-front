export function pageDescription(): string | null {
  return (
    document.head
      .querySelector('meta[name="description"]')
      ?.getAttribute('content') ?? null
  );
}
