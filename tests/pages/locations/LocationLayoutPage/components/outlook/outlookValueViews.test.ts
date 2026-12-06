import { describe, expect, it } from 'vitest';

import {
  toAttentionView,
  toFlightStateView,
  toHemisphereView,
  toNoDateReasonView,
  toPointView,
  toRemedyPurposeView,
  toUnavailableReasonView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/outlookValueViews';

const UNKNOWN_VALUES = ['', 'later', 'NOW'];

const NORMALIZERS: ReadonlyArray<
  readonly [string, (value: string) => string, readonly string[]]
> = [
  ['toAttentionView', toAttentionView, ['now', 'soon', 'watch', 'none']],
  ['toUnavailableReasonView', toUnavailableReasonView, ['noSiteCoordinates']],
  ['toHemisphereView', toHemisphereView, ['north', 'south']],
  ['toPointView', toPointView, ['start', 'peak', 'end']],
  ['toFlightStateView', toFlightStateView, ['expected', 'underway', 'over']],
  [
    'toNoDateReasonView',
    toNoDateReasonView,
    [
      'weatherHistoryIncomplete',
      'typicalTemperaturesUnavailable',
      'notReachedWithinYear'
    ]
  ],
  ['toRemedyPurposeView', toRemedyPurposeView, ['preventive', 'curative']]
];

describe.each(NORMALIZERS)('%s', (_name, normalize, known) => {
  it.each(known)('keeps the known value %s', (value) => {
    expect(normalize(value)).toBe(value);
  });

  it.each(UNKNOWN_VALUES)(
    'turns the unknown value "%s" into unknown',
    (value) => {
      expect(normalize(value)).toBe('unknown');
    }
  );
});
