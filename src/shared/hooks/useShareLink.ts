import { useRef, useState } from 'react';

import { t } from '../../i18n/core/t';
import { isAbortError } from '../../services/requestSignal';
import { toAbsoluteUrl } from '../seo/canonicalUrl';
import { useToastActions } from '../toast/useToast';
import { copyText } from '../utils/copyText';

export interface ShareLinkOptions {
  readonly name: string;
  readonly path: string;
}

const SHARE_OUTCOMES = {
  closed: 'closed',
  unavailable: 'unavailable'
} as const;

type ShareOutcome = (typeof SHARE_OUTCOMES)[keyof typeof SHARE_OUTCOMES];

async function openNativeMenu(data: ShareData): Promise<ShareOutcome> {
  if (!('share' in navigator)) return SHARE_OUTCOMES.unavailable;
  try {
    await navigator.share(data);
    return SHARE_OUTCOMES.closed;
  } catch (error) {
    return isAbortError(error)
      ? SHARE_OUTCOMES.closed
      : SHARE_OUTCOMES.unavailable;
  }
}

export function useShareLink({ name, path }: ShareLinkOptions) {
  const { dismissAll, showSuccessToast, showErrorToast } = useToastActions();
  const isOpenRef = useRef(false);
  const [isSharing, setIsSharing] = useState(false);

  async function shareOrCopy() {
    const url = toAbsoluteUrl(path);
    const text = t('shareRecord.text', { name });
    const outcome = await openNativeMenu({ title: text, text, url });
    if (outcome === SHARE_OUTCOMES.closed) return;

    if (await copyText(url)) {
      showSuccessToast(t('shareRecord.copied'));
    } else {
      showErrorToast(t('shareRecord.copy_failed', { url }));
    }
  }

  async function share(): Promise<void> {
    if (isOpenRef.current) return;
    isOpenRef.current = true;
    setIsSharing(true);
    dismissAll();
    await shareOrCopy();
    isOpenRef.current = false;
    setIsSharing(false);
  }

  return { share, isSharing };
}
