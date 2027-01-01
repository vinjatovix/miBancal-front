export const CARD_WITHOUT_DELETION = {
  'data-ignores-deletion': true
} as const;

export function ignoresDeletion(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest('[data-ignores-deletion]') !== null
  );
}
