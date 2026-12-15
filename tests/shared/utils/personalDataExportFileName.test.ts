import { describe, expect, it } from 'vitest';

import {
  buildFallbackExportFileName,
  parseExportFileName,
  resolveExportFileName
} from '../../../src/shared/utils/personalDataExportFileName';

const SERVER_FILE_NAME = 'agro-data-export-2026-12-10.json';
const SERVER_HEADER = `attachment; filename="${SERVER_FILE_NAME}"`;
const LATE_EVENING_IN_BOGOTA = new Date('2026-12-10T23:30:00-05:00');

describe('parseExportFileName', () => {
  it('returns the file name of a header that matches the contract pattern', () => {
    expect(parseExportFileName(SERVER_HEADER)).toBe(SERVER_FILE_NAME);
  });

  it.each([
    ['a missing header', null],
    ['an inline disposition', `inline; filename="${SERVER_FILE_NAME}"`],
    [
      'an extended filename',
      `attachment; filename*=UTF-8''${SERVER_FILE_NAME}`
    ],
    ['another file name', 'attachment; filename="passwords.json"'],
    ['extra quotes', `attachment; filename=""${SERVER_FILE_NAME}""`],
    ['extra spaces', `attachment;  filename="${SERVER_FILE_NAME}"`],
    ['text before', `x attachment; filename="${SERVER_FILE_NAME}"`],
    ['text after', `${SERVER_HEADER}; size=10`],
    [
      'a path in the name',
      'attachment; filename="../agro-data-export-2026-12-10.json"'
    ]
  ])('returns null for %s', (_, header) => {
    expect(parseExportFileName(header)).toBeNull();
  });
});

describe('buildFallbackExportFileName', () => {
  it('uses the UTC day of the given instant', () => {
    expect(buildFallbackExportFileName(LATE_EVENING_IN_BOGOTA)).toBe(
      'agro-data-export-2026-12-11.json'
    );
  });
});

describe('resolveExportFileName', () => {
  it('prefers the server file name when the header is valid', () => {
    expect(resolveExportFileName(SERVER_HEADER, LATE_EVENING_IN_BOGOTA)).toBe(
      SERVER_FILE_NAME
    );
  });

  it('falls back to the UTC day when the header is invalid', () => {
    expect(
      resolveExportFileName('inline; filename="x.json"', LATE_EVENING_IN_BOGOTA)
    ).toBe('agro-data-export-2026-12-11.json');
  });

  it('falls back to the UTC day when the header is missing', () => {
    expect(resolveExportFileName(null, LATE_EVENING_IN_BOGOTA)).toBe(
      'agro-data-export-2026-12-11.json'
    );
  });
});
