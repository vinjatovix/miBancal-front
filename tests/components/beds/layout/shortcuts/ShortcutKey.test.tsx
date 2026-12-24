import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ShortcutKey from '../../../../../src/components/beds/layout/shortcuts/ShortcutKey';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  type LayoutShortcutId
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';

describe('ShortcutKey', () => {
  it.each<readonly [LayoutShortcutId, string]>([
    [IDS.rotateBed, 'R'],
    [IDS.deleteCrops, 'Supr'],
    [IDS.duplicateCrops, 'D'],
    [IDS.redo, 'Ctrl + Mayús + Z']
  ])('shows the first key of %s in Spanish', (id, label) => {
    const { container } = render(<ShortcutKey id={id} />);

    expect(container.querySelector('kbd')?.textContent).toBe(label);
  });

  it('stays out of the accessible name of its button', () => {
    const { container } = render(<ShortcutKey id={IDS.save} />);

    expect(container.querySelector('kbd')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
  });
});
