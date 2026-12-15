import { describe, expect, it } from 'vitest';

import { anomalyOutlookMessages } from '../../src/i18n/messages/anomalyOutlook';
import { weatherMessages } from '../../src/i18n/messages/weather';
import { findForbiddenOutlookWording } from '../test-utils/outlookVocabulary';

function collectLeaves(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (typeof node !== 'object' || node === null) return [];
  return Object.values(node).flatMap(collectLeaves);
}

function outlookTexts(): string[] {
  return [
    ...collectLeaves(anomalyOutlookMessages),
    weatherMessages.weather.tabs.plagas,
    weatherMessages.weather.tabs.plagasShort
  ];
}

describe('findForbiddenOutlookWording', () => {
  it.each([
    [
      'Infección confirmada en la parcela',
      ['Infección confirmada', 'Infección']
    ],
    ['Diagnóstico de la hoja', ['Diagnóstico']],
    ['Sin riesgo esta semana', ['Sin riesgo']],
    ['Hay infección en la viña', ['infección']],
    ['Condiciones de infección y una infeccion suelta', ['infeccion']]
  ])('flags the forbidden wording in "%s"', (text, expected) => {
    expect(findForbiddenOutlookWording(text)).toEqual(expected);
  });

  it('accepts infection only inside infection conditions', () => {
    expect(
      findForbiddenOutlookWording(
        'Condiciones de infección: inspecciona o protege'
      )
    ).toEqual([]);
  });
});

describe('anomaly outlook vocabulary', () => {
  it('never uses confirmed infection, diagnosis or no-risk wording', () => {
    const texts = outlookTexts();
    const offending = texts.filter(
      (text) => findForbiddenOutlookWording(text).length > 0
    );

    expect(texts).toContain(
      anomalyOutlookMessages.anomalyOutlook.panel.loading
    );
    expect(offending).toEqual([]);
  });
});
