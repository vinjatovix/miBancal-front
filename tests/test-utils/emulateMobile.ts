import { vi } from 'vitest';

export const ORIENTATIONS = {
  landscape: 'landscape',
  portrait: 'portrait'
} as const;

type Orientation = (typeof ORIENTATIONS)[keyof typeof ORIENTATIONS];

export function emulateMobile(
  orientation: Orientation = ORIENTATIONS.portrait
): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes(orientation),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  }));
}
