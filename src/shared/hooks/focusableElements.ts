const FOCUSABLE_SELECTOR =
  'button, a[href], area[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter((element) => !element.matches(':disabled'));
}
