import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import BlockableActionButton from '../../../../src/components/beds/layout/BlockableActionButton';
import { LAYOUT_SHORTCUT_IDS } from '../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';

describe('BlockableActionButton', () => {
  it('keeps showing and announcing its key while it is blocked', () => {
    render(
      <BlockableActionButton
        icon="calendar_today"
        label="Crear recordatorio"
        blockedReason="Guarda los cambios antes"
        disabled={false}
        onClick={vi.fn()}
        shortcut={LAYOUT_SHORTCUT_IDS.createReminder}
      />
    );

    const button = screen.getByRole('button', { name: 'Crear recordatorio' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('aria-keyshortcuts', 'C');
    expect(button.querySelector('kbd')?.textContent).toBe('C');
  });
});
