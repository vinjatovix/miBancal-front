import { afterEach, describe, expect, it } from 'vitest';

import { isModalDialogOpen } from '../../../src/shared/utils/modalDialog';

function appendDialog(ariaModal: string): void {
  const dialog = document.createElement('div');
  dialog.setAttribute('aria-modal', ariaModal);
  document.body.append(dialog);
}

describe('isModalDialogOpen', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('returns false without a modal dialog', () => {
    expect(isModalDialogOpen()).toBe(false);
  });

  it.each([
    ['true', true],
    ['false', false]
  ])('detects a dialog with aria-modal %s', (ariaModal, expected) => {
    appendDialog(ariaModal);

    expect(isModalDialogOpen()).toBe(expected);
  });
});
