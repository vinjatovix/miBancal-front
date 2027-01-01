const EDITABLE_TAGS: ReadonlySet<string> = new Set([
  'input',
  'textarea',
  'select'
]);

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    EDITABLE_TAGS.has(target.tagName.toLowerCase()) || target.isContentEditable
  );
}
