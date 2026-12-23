import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LayoutContextPanel from '../../../../src/pages/locations/LocationLayoutPage/components/LayoutContextPanel';
import { CONTEXT_PANEL_VARIANTS } from '../../../../src/pages/locations/LocationLayoutPage/components/contextPanelVariants';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';

const POINTER_ID = 7;

beforeEach(stubPointerCapture);

afterEach(restorePointerCapture);

function dragSheet(distance: number) {
  const onRequestClose = vi.fn();
  render(
    <LayoutContextPanel
      open
      variant={CONTEXT_PANEL_VARIANTS.palette}
      isMobileSheet
      onRequestClose={onRequestClose}
    />
  );
  const handle = screen
    .getByRole('dialog')
    .querySelector('.layout-context-panel__drag-zone');
  if (!handle) throw new Error('The sheet has no drag zone');
  fireEvent.pointerDown(handle, { pointerId: POINTER_ID, clientY: 0 });
  fireEvent.pointerUp(handle, { pointerId: POINTER_ID, clientY: distance });
  return { handle, onRequestClose };
}

describe('LayoutContextPanel dragged down', () => {
  it('closes the sheet and releases the pointer it had captured', () => {
    vi.mocked(Element.prototype.hasPointerCapture).mockReturnValue(true);

    const { handle, onRequestClose } = dragSheet(97);

    expect(handle.setPointerCapture).toHaveBeenCalledWith(POINTER_ID);
    expect(handle.releasePointerCapture).toHaveBeenCalledWith(POINTER_ID);
    expect(onRequestClose).toHaveBeenCalledOnce();
  });

  it('releases nothing when the browser already took the capture away', () => {
    const { handle, onRequestClose } = dragSheet(97);

    expect(handle.releasePointerCapture).not.toHaveBeenCalled();
    expect(onRequestClose).toHaveBeenCalledOnce();
  });

  it('keeps the sheet open after a short drag', () => {
    const { onRequestClose } = dragSheet(96);

    expect(onRequestClose).not.toHaveBeenCalled();
  });
});
