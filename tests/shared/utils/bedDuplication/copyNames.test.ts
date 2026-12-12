import { describe, expect, it } from 'vitest';

import { MAX_BED_NAME_LENGTH } from '../../../../src/shared/utils/bedDuplication/bedDuplicationTypes';
import {
  nextCopyNames,
  nextFreeCopyName
} from '../../../../src/shared/utils/bedDuplication/copyNames';

describe('nextCopyNames', () => {
  it('starts at 2 when only the base name is taken', () => {
    expect(nextCopyNames('Maceta', ['Maceta'], 2)).toEqual([
      'Maceta 2',
      'Maceta 3'
    ]);
  });

  it('fills the lowest free numbers around existing copies', () => {
    expect(
      nextCopyNames('Maceta', ['Maceta', 'Maceta 2', 'Maceta 4'], 2)
    ).toEqual(['Maceta 3', 'Maceta 5']);
  });

  it('appends the suffix after a trailing number in the base name', () => {
    expect(nextCopyNames('Huerto 2024', ['Huerto 2024'], 1)).toEqual([
      'Huerto 2024 2'
    ]);
  });

  it('compares names ignoring case and accents', () => {
    expect(nextCopyNames('Maceta', ['maceta 2'], 1)).toEqual(['Maceta 3']);
    expect(nextCopyNames('Tomatería', ['TOMATERIA 2'], 1)).toEqual([
      'Tomatería 3'
    ]);
  });

  it('never repeats a name inside the same duplication', () => {
    const names = nextCopyNames('Maceta', [], 20);

    expect(new Set(names).size).toBe(20);
    expect(names[0]).toBe('Maceta 2');
    expect(names[19]).toBe('Maceta 21');
  });

  it('trims the base so the full name fits the limit', () => {
    const base = 'a'.repeat(MAX_BED_NAME_LENGTH);

    const [name] = nextCopyNames(base, [], 1);

    expect(name).toHaveLength(MAX_BED_NAME_LENGTH);
    expect(name.endsWith(' 2')).toBe(true);
  });

  it('does not leave a double space before the suffix when trimming', () => {
    const base = `${'a'.repeat(MAX_BED_NAME_LENGTH - 3)} b`;

    const [name] = nextCopyNames(base, [], 1);

    expect(name).not.toContain('  ');
    expect(name.length).toBeLessThanOrEqual(MAX_BED_NAME_LENGTH);
  });
});

describe('nextFreeCopyName', () => {
  it('returns the next free name after a server conflict', () => {
    expect(nextFreeCopyName('Maceta', ['Maceta', 'Maceta 2'])).toBe('Maceta 3');
  });
});
