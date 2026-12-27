import { useState } from 'react';

import { TERMS_OF_USE_VERSION } from '../../../shared/legal/legalDocuments';

const STORAGE_KEY_PREFIX = `agro_legal_change_notice_${TERMS_OF_USE_VERSION}_`;
const CLOSED_VALUE = 'closed';

interface LegalChangeNoticeState {
  readonly isClosed: boolean;
  readonly close: () => void;
}

function wasClosedBy(accountId: string): boolean {
  try {
    return (
      localStorage.getItem(`${STORAGE_KEY_PREFIX}${accountId}`) === CLOSED_VALUE
    );
  } catch {
    return false;
  }
}

function rememberClosedBy(accountId: string): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${accountId}`, CLOSED_VALUE);
  } catch {
    return;
  }
}

export function useLegalChangeNotice(
  accountId: string
): LegalChangeNoticeState {
  const [isClosed, setIsClosed] = useState(() => wasClosedBy(accountId));

  const close = () => {
    rememberClosedBy(accountId);
    setIsClosed(true);
  };

  return { isClosed, close };
}
