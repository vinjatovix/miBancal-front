import { t } from '../../../i18n/core/t';
import {
  isSessionStored,
  SESSION_ENDINGS,
  subscribeToSessionEnd,
  type SessionEnding
} from '../../../shared/auth/session';
import { TOAST_VARIANTS, toastStore } from '../../../shared/toast/toastStore';

const EXPLANATION_TOAST_ID = 'unconfirmed-account-deletion';

let stopListening: (() => void) | null = null;

function showExplanation(message: string): void {
  toastStore.dismissToast(EXPLANATION_TOAST_ID);
  toastStore.addToast({
    id: EXPLANATION_TOAST_ID,
    message,
    variant: TOAST_VARIANTS.info,
    duration: 0,
    isPinned: true
  });
}

function explainSessionEnd(ending: SessionEnding): void {
  forgetUnconfirmedDeletion();
  if (ending === SESSION_ENDINGS.rejected) {
    showExplanation(t('settings.delete_account.probably_registered'));
  }
  if (ending === SESSION_ENDINGS.closedInOtherTab) {
    showExplanation(t('settings.delete_account.maybe_registered'));
  }
}

export function rememberUnconfirmedDeletion(sessionToken: string | null): void {
  if (sessionToken === null || !isSessionStored(sessionToken)) {
    showExplanation(t('settings.delete_account.maybe_registered'));
    return;
  }
  stopListening ??= subscribeToSessionEnd(explainSessionEnd);
}

export function forgetUnconfirmedDeletion(): void {
  stopListening?.();
  stopListening = null;
}
