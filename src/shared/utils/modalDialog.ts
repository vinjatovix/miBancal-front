export function isModalDialogOpen(ignoredArea?: Element | null): boolean {
  const dialogs = document.querySelectorAll('[aria-modal="true"]');
  return [...dialogs].some((dialog) => !ignoredArea?.contains(dialog));
}
