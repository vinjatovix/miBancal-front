import { describe, expect, it } from 'vitest';

import type {
  DuplicatedBed,
  DuplicationResult
} from '../../../../src/shared/utils/bedDuplication/bedDuplicationTypes';
import { summarizeDuplication } from '../../../../src/shared/utils/bedDuplication/duplicationSummary';

function copy(overrides: Partial<DuplicatedBed> = {}): DuplicatedBed {
  return {
    id: 'id',
    name: 'Maceta 2',
    placed: true,
    outsideFrame: false,
    outsideView: false,
    cropsCopied: null,
    ...overrides
  };
}

function result(overrides: Partial<DuplicationResult> = {}): DuplicationResult {
  return {
    requested: 1,
    created: [copy()],
    failedAt: null,
    layoutError: null,
    cropsRequested: false,
    ...overrides
  };
}

describe('summarizeDuplication', () => {
  it('is complete when everything was created, placed and sown', () => {
    const figures = summarizeDuplication(
      result({
        cropsRequested: true,
        created: [copy({ cropsCopied: true })]
      })
    );

    expect(figures.isComplete).toBe(true);
    expect(figures.placedCount).toBe(1);
  });

  it('lists unplaced copies and counts the ones outside the frame', () => {
    const figures = summarizeDuplication(
      result({
        requested: 3,
        created: [
          copy({ name: 'A', outsideFrame: true }),
          copy({ name: 'B', placed: false }),
          copy({ name: 'C' })
        ]
      })
    );

    expect(figures.unplacedNames).toEqual(['B']);
    expect(figures.outsideFrameCount).toBe(1);
    expect(figures.isComplete).toBe(false);
  });

  it('names copies left without crops only when crops were requested', () => {
    const created = [copy({ name: 'A', cropsCopied: false })];

    expect(
      summarizeDuplication(result({ created, cropsRequested: true }))
        .withoutCropsNames
    ).toEqual(['A']);
    expect(
      summarizeDuplication(result({ created, cropsRequested: false }))
        .withoutCropsNames
    ).toEqual([]);
  });

  it('is incomplete when a creation failed', () => {
    expect(summarizeDuplication(result({ failedAt: 0 })).isComplete).toBe(
      false
    );
  });
});
