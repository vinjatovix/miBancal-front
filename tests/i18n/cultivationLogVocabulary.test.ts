import { describe, expect, it } from 'vitest';

import { cultivationLogMessages } from '../../src/i18n/messages/cultivationLog';

const FORBIDDEN_WORDING =
  /\b(recordatorios?|agenda|editar|cosecha final|termina|terminado)\b/i;

function collectLeaves(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (typeof node !== 'object' || node === null) return [];
  return Object.values(node).flatMap(collectLeaves);
}

describe('cultivation log vocabulary', () => {
  it('collects the texts of the page', () => {
    expect(collectLeaves(cultivationLogMessages)).toContain(
      cultivationLogMessages.cultivationLog.page.title
    );
  });

  it.each([
    'Completa el recordatorio.',
    'Mira la agenda.',
    'Editar',
    'Es la cosecha final.',
    'El cultivo termina.',
    'Cultivo terminado'
  ])('flags «%s»', (text) => {
    expect(text).toMatch(FORBIDDEN_WORDING);
  });

  it('never suggests edits nor effects on crops or reminders', () => {
    const offending = collectLeaves(cultivationLogMessages).filter((text) =>
      FORBIDDEN_WORDING.test(text)
    );

    expect(offending).toEqual([]);
  });
});
