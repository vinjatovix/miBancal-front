import { useState } from 'react';

import {
  PRIVACY_POLICY_VERSION,
  TERMS_OF_USE_VERSION
} from '../../../shared/legal/legalDocuments';

const TERMS_KEY_PREFIX = `agro_legal_change_notice_${TERMS_OF_USE_VERSION}_`;
const PRIVACY_KEY_PREFIX = `agro_privacy_change_notice_${PRIVACY_POLICY_VERSION}_`;
const CLOSED_VALUE = 'closed';

interface PendingChanges {
  readonly terms: boolean;
  readonly privacy: boolean;
}

interface LegalChangeNoticeState {
  readonly pending: PendingChanges;
  readonly close: () => void;
}

const NOTHING_PENDING: PendingChanges = { terms: false, privacy: false };

function wasClosed(key: string): boolean {
  try {
    return localStorage.getItem(key) === CLOSED_VALUE;
  } catch {
    return false;
  }
}

function rememberClosed(key: string): void {
  try {
    localStorage.setItem(key, CLOSED_VALUE);
  } catch {
    return;
  }
}

export function useLegalChangeNotice(
  accountId: string
): LegalChangeNoticeState {
  const termsKey = `${TERMS_KEY_PREFIX}${accountId}`;
  const privacyKey = `${PRIVACY_KEY_PREFIX}${accountId}`;
  const [pending, setPending] = useState<PendingChanges>(() => ({
    terms: !wasClosed(termsKey),
    privacy: !wasClosed(privacyKey)
  }));

  const close = () => {
    rememberClosed(termsKey);
    rememberClosed(privacyKey);
    setPending(NOTHING_PENDING);
  };

  return { pending, close };
}
