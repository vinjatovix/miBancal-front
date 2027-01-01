import { describe, expect, it } from 'vitest';

import {
  duplicationBlockedKey,
  type DuplicationBlockInput
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/bedDuplicationBlock';

function input(
  overrides: Partial<DuplicationBlockInput> = {}
): DuplicationBlockInput {
  return {
    hasPositionChanges: false,
    hasPlantingChanges: false,
    isSaving: false,
    shapeKind: 'rectangle',
    isPlaced: true,
    ...overrides
  };
}

describe('duplicationBlockedKey', () => {
  it('allows duplicating a placed rectangular or round bed', () => {
    expect(duplicationBlockedKey(input())).toBeNull();
    expect(duplicationBlockedKey(input({ shapeKind: 'circle' }))).toBeNull();
  });

  it('blocks when the bed is not placed', () => {
    expect(duplicationBlockedKey(input({ isPlaced: false }))).toBe(
      'bed.duplicate.blocked_unplaced'
    );
  });

  it('blocks while saving', () => {
    expect(duplicationBlockedKey(input({ isSaving: true }))).toBe(
      'bed.duplicate.blocked_saving'
    );
  });

  it('explains the save before the changes that it is sending', () => {
    expect(
      duplicationBlockedKey(input({ isSaving: true, hasPositionChanges: true }))
    ).toBe('bed.duplicate.blocked_saving');
  });

  it('blocks with unsaved position or planting changes', () => {
    expect(duplicationBlockedKey(input({ hasPositionChanges: true }))).toBe(
      'bed.duplicate.blocked_unsaved'
    );
    expect(duplicationBlockedKey(input({ hasPlantingChanges: true }))).toBe(
      'bed.duplicate.blocked_unsaved'
    );
  });

  it('blocks unknown shapes', () => {
    expect(duplicationBlockedKey(input({ shapeKind: 'polygon' }))).toBe(
      'bed.duplicate.blocked_shape'
    );
  });
});
