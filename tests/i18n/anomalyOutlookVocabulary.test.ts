import { describe, expect, it } from 'vitest';

import { anomalyOutlookMessages } from '../../src/i18n/messages/anomalyOutlook';
import { weatherMessages } from '../../src/i18n/messages/weather';

const FORBIDDEN_VOCABULARY = /infecci[oó]n|diagn[oó]stic|sin riesgo/i;

function collectLeaves(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (typeof node !== 'object' || node === null) return [];
  return Object.values(node).flatMap(collectLeaves);
}

function outlookTexts(): string[] {
  return [
    ...collectLeaves(anomalyOutlookMessages),
    weatherMessages.weather.tabs.plagas
  ];
}

describe('anomaly outlook vocabulary', () => {
  it('never uses infection, diagnosis or no-risk wording', () => {
    const texts = outlookTexts();
    const offending = texts.filter((text) => FORBIDDEN_VOCABULARY.test(text));

    expect(texts).toContain(
      anomalyOutlookMessages.anomalyOutlook.panel.loading
    );
    expect(offending).toEqual([]);
  });
});
