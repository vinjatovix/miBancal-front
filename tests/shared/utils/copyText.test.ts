import { afterEach, describe, expect, it } from 'vitest';

import { copyText } from '../../../src/shared/utils/copyText';
import {
  removeShareAndClipboard,
  stubClipboard
} from '../../test-utils/stubShareAndClipboard';

describe('copyText', () => {
  afterEach(removeShareAndClipboard);

  it('answers true once the text is in the clipboard', async () => {
    const writeText = stubClipboard();

    await expect(copyText('zinnia')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('zinnia');
  });

  it('answers false when the browser refuses to copy', async () => {
    stubClipboard().mockRejectedValue(new Error('denied'));

    await expect(copyText('zinnia')).resolves.toBe(false);
  });

  it('answers false in a browser without clipboard', async () => {
    await expect(copyText('zinnia')).resolves.toBe(false);
  });
});
