export function mapErrorTexts<F extends string, E>(
  errors: Partial<Record<F, E>>,
  toText: (field: F, error: E) => string
): Partial<Record<F, string>> {
  const texts: Partial<Record<F, string>> = {};
  for (const field in errors) {
    const error = errors[field];
    if (error !== undefined) texts[field] = toText(field, error);
  }
  return texts;
}
