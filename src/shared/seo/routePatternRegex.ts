const PARAMETER_SEGMENT = /^:\w+$/;
const REGEX_SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\-]/g;

function toSegmentExpression(segment: string): string {
  return PARAMETER_SEGMENT.test(segment)
    ? '[^/]+'
    : segment.replace(REGEX_SPECIAL_CHARACTERS, String.raw`\$&`);
}

function toPathExpression(pattern: string): string {
  return pattern.split('/').map(toSegmentExpression).join('/');
}

export function toServerAlternation(patterns: readonly string[]): string {
  return `(?i)^(?:${patterns.map(toPathExpression).join('|')})$`;
}
