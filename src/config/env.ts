export function parseOptionalEnv(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function parseRequiredEnv(name: string, value: unknown): string {
  const parsed = parseOptionalEnv(value);
  if (!parsed) {
    throw new Error(`Falta la variable de entorno obligatoria: ${name}`);
  }
  return parsed;
}

export function parseBooleanEnv(value: unknown): boolean {
  return parseOptionalEnv(value) === 'true';
}

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseCalendarDateEnv(value: unknown): string | undefined {
  const parsed = parseOptionalEnv(value);
  return parsed &&
    CALENDAR_DATE.test(parsed) &&
    !Number.isNaN(Date.parse(parsed))
    ? parsed
    : undefined;
}

export const API_URL: string = parseRequiredEnv(
  'VITE_API_URL',
  import.meta.env.VITE_API_URL
);
export const GOOGLE_CLIENT_ID: string | undefined = parseOptionalEnv(
  import.meta.env.VITE_GOOGLE_CLIENT_ID
);
export const GITHUB_CLIENT_ID: string | undefined = parseOptionalEnv(
  import.meta.env.VITE_GITHUB_CLIENT_ID
);
export const IS_DEV = parseBooleanEnv(import.meta.env.VITE_SHOW_DEV_BANNER);
export const LEGAL_NOTICE_UNTIL: string | undefined = parseCalendarDateEnv(
  import.meta.env.VITE_LEGAL_NOTICE_UNTIL
);
