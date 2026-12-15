import { describe, expect, it } from 'vitest';

import { findSecurityTxtFindings } from '../../scripts/securityTxtFindings';

const NOW = new Date('2026-12-11T00:00:00.000Z');

const LINES = {
  security: 'Contact: mailto:security@mibancal.app',
  hola: 'Contact: mailto:hola@mibancal.app',
  expires: 'Expires: 2027-12-01T00:00:00.000Z',
  languages: 'Preferred-Languages: es, en',
  canonicalWww: 'Canonical: https://www.mibancal.app/.well-known/security.txt',
  canonicalDev: 'Canonical: https://dev.mibancal.app/.well-known/security.txt'
};

function securityTxt(overrides: Partial<typeof LINES> = {}): string {
  const lines = { ...LINES, ...overrides };
  return `${Object.values(lines)
    .filter((line) => line !== '')
    .join('\n')}\n`;
}

function messagesOf(content: string): string[] {
  return findSecurityTxtFindings(content, NOW).map(
    (finding) => finding.message
  );
}

describe('findSecurityTxtFindings', () => {
  it('reports nothing for a valid file', () => {
    const messages = messagesOf(securityTxt());

    expect(messages).toEqual([]);
  });

  it.each([
    ['the security contact', { security: '' }],
    ['the general contact', { hola: '' }]
  ])('reports a missing contact: %s', (_, overrides) => {
    const messages = messagesOf(securityTxt(overrides));

    expect(messages).toContainEqual(expect.stringContaining('Contact'));
  });

  it('reports contacts declared in the wrong order', () => {
    const messages = messagesOf(
      securityTxt({ security: LINES.hola, hola: LINES.security })
    );

    expect(messages).toContainEqual(expect.stringContaining('Contact'));
  });

  it.each([
    ['is missing', ''],
    ['has no time zone', 'Expires: 2027-12-01T00:00:00'],
    ['is not ISO 8601', 'Expires: 1 de diciembre de 2027']
  ])('reports an Expires field that %s', (_, expires) => {
    const messages = messagesOf(securityTxt({ expires }));

    expect(messages).toContainEqual(expect.stringContaining('Expires'));
  });

  it.each([
    ['has already passed', 'Expires: 2026-12-01T00:00:00.000Z'],
    ['is less than 30 days away', 'Expires: 2027-01-09T00:00:00.000Z']
  ])(
    'reports an expiry that %s with the date and how to renew it',
    (_, expires) => {
      const messages = messagesOf(securityTxt({ expires }));

      expect(messages).toContainEqual(
        expect.stringContaining(expires.replace('Expires: ', ''))
      );
      expect(messages).toContainEqual(
        expect.stringContaining(
          'actualiza Expires en public/.well-known/security.txt a una fecha ≤ 1 año'
        )
      );
    }
  );

  it('accepts an expiry exactly 31 days away', () => {
    const messages = messagesOf(
      securityTxt({ expires: 'Expires: 2027-01-11T00:00:00.000Z' })
    );

    expect(messages).toEqual([]);
  });

  it('reports an expiry more than one year away', () => {
    const messages = messagesOf(
      securityTxt({ expires: 'Expires: 2027-12-12T00:00:00.000Z' })
    );

    expect(messages).toContainEqual(expect.stringContaining('Expires'));
  });

  it.each([
    ['are missing', ''],
    ['are declared in another order', 'Preferred-Languages: en, es']
  ])('reports preferred languages that %s', (_, languages) => {
    const messages = messagesOf(securityTxt({ languages }));

    expect(messages).toContainEqual(
      expect.stringContaining('Preferred-Languages')
    );
  });

  it.each([
    ['production', { canonicalWww: '' }],
    ['development', { canonicalDev: '' }]
  ])('reports the missing %s canonical URL', (_, overrides) => {
    const messages = messagesOf(securityTxt(overrides));

    expect(messages).toContainEqual(expect.stringContaining('Canonical'));
  });
});
