import { describe, expect, it } from 'vitest';

import { TASK_ICONS } from '../../../../src/pages/journal/utils/taskIcons';

describe('TASK_ICONS', () => {
  it('gives every kind of work an icon of its own', () => {
    const icons = Object.values(TASK_ICONS);

    expect(new Set(icons).size).toBe(icons.length);
  });
});
