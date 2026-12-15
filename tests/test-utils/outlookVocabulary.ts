const FORBIDDEN_PATTERNS: readonly RegExp[] = [
  /infecci[oó]n confirmada/gi,
  /diagn[oó]stic\p{L}*/giu,
  /sin riesgo/gi
];

const ALLOWED_INFECTION_WORDING = /condiciones de infecci[oó]n/gi;
const LOOSE_INFECTION_WORDING = /infecci[oó]n/gi;

function matchesOf(text: string, pattern: RegExp): string[] {
  return Array.from(text.matchAll(pattern), (match) => match[0]);
}

export function findForbiddenOutlookWording(text: string): string[] {
  const withoutAllowed = text.replace(ALLOWED_INFECTION_WORDING, '');
  return [
    ...FORBIDDEN_PATTERNS.flatMap((pattern) => matchesOf(text, pattern)),
    ...matchesOf(withoutAllowed, LOOSE_INFECTION_WORDING)
  ];
}
