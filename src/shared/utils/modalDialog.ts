export function isModalDialogOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null;
}
