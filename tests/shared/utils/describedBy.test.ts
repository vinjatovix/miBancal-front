import { describe, expect, it } from 'vitest';

import { describedBy } from '../../../src/shared/utils/describedBy';

describe('describedBy', () => {
  it('joins the ids that apply', () => {
    expect(describedBy('hint', false, undefined, 'error')).toBe('hint error');
  });

  it('gives no attribute when nothing applies', () => {
    expect(describedBy(false, undefined)).toBeUndefined();
  });
});
