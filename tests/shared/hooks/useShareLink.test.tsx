import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { t } from '../../../src/i18n/core/t';
import { useShareLink } from '../../../src/shared/hooks/useShareLink';
import { familyPath } from '../../../src/shared/seo/recordPaths';
import { toastStore } from '../../../src/shared/toast/toastStore';
import { createDeferred } from '../../test-utils/createDeferred';
import {
  removeShareAndClipboard,
  stubClipboard,
  stubNativeShare
} from '../../test-utils/stubShareAndClipboard';

const ZINNIA = { name: 'Zinnia', path: '/plants/zinnia' };
const ZINNIA_URL = 'https://www.mibancal.app/plants/zinnia';

function renderShareLink(record = ZINNIA) {
  return renderHook(() => useShareLink(record)).result;
}

function shownMessages() {
  return toastStore.getSnapshot().map((toast) => toast.message);
}

describe('useShareLink', () => {
  beforeEach(() => {
    toastStore.clearToasts();
  });

  afterEach(() => {
    removeShareAndClipboard();
    window.history.replaceState(null, '', '/');
  });

  it('opens the native menu with the name and the public address', async () => {
    const share = stubNativeShare();
    const writeText = stubClipboard();
    const result = renderShareLink();

    await act(() => result.current.share());

    expect(share).toHaveBeenCalledWith({
      title: 'Zinnia en MiBancal',
      text: 'Zinnia en MiBancal',
      url: ZINNIA_URL
    });
    expect(writeText).not.toHaveBeenCalled();
    expect(shownMessages()).toEqual([]);
  });

  it('leaves the parameters of the current address out', async () => {
    window.history.replaceState(null, '', '/plants/zinnia?hemisphere=south');
    const share = stubNativeShare();
    const result = renderShareLink();

    await act(() => result.current.share());

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ url: ZINNIA_URL })
    );
  });

  it('shares the same address that the record declares as canonical', async () => {
    const share = stubNativeShare();
    const path = familyPath('Liliáceas y otras');
    const result = renderShareLink({ name: 'Liliáceas', path });

    await act(() => result.current.share());

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://www.mibancal.app/families/Lili%C3%A1ceas%20y%20otras'
      })
    );
  });

  it('stays silent when the person cancels the menu', async () => {
    stubNativeShare().mockRejectedValue(
      new DOMException('cancelled', 'AbortError')
    );
    const writeText = stubClipboard();
    const result = renderShareLink();

    await act(() => result.current.share());

    expect(writeText).not.toHaveBeenCalled();
    expect(shownMessages()).toEqual([]);
  });

  it('copies the address when the native menu fails', async () => {
    stubNativeShare().mockRejectedValue(
      new DOMException('refused', 'NotAllowedError')
    );
    const writeText = stubClipboard();
    const result = renderShareLink();

    await act(() => result.current.share());

    expect(writeText).toHaveBeenCalledWith(ZINNIA_URL);
    expect(shownMessages()).toEqual([t('shareRecord.copied')]);
  });

  it('copies the address in a browser without native menu', async () => {
    const writeText = stubClipboard();
    const result = renderShareLink();

    await act(() => result.current.share());

    expect(writeText).toHaveBeenCalledWith(ZINNIA_URL);
    expect(shownMessages()).toEqual([t('shareRecord.copied')]);
  });

  it('shows the address when it cannot be copied', async () => {
    const result = renderShareLink();

    await act(() => result.current.share());

    expect(shownMessages()).toEqual([expect.stringContaining(ZINNIA_URL)]);
  });

  it('opens a single menu while the first one is still open', async () => {
    const share = stubNativeShare();
    const menu = createDeferred<void>();
    share.mockReturnValue(menu.promise);
    const result = renderShareLink();

    act(() => {
      void result.current.share();
      void result.current.share();
    });

    expect(result.current.isSharing).toBe(true);
    expect(share).toHaveBeenCalledTimes(1);

    menu.resolve();
    await waitFor(() => expect(result.current.isSharing).toBe(false));
  });

  it('can share again once the menu is closed', async () => {
    const share = stubNativeShare();
    const result = renderShareLink();

    await act(() => result.current.share());
    await act(() => result.current.share());

    expect(share).toHaveBeenCalledTimes(2);
  });
});
