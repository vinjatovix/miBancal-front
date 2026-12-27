import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/settings';
import {
  forgetUnconfirmedDeletion,
  rememberUnconfirmedDeletion
} from '../../../../src/pages/settings/utils/unconfirmedDeletion';
import {
  clearStoredToken,
  notifySessionEnded,
  SESSION_ENDINGS,
  setStoredToken
} from '../../../../src/shared/auth/session';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../src/shared/toast/toastStore';
import {
  OTHER_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../../../fixtures/auth/authFixtures';
import {
  DELETION_MAYBE_REGISTERED,
  DELETION_PROBABLY_REGISTERED
} from '../../../fixtures/users/accountDeletion';

function expectSingleExplanation(message: string) {
  expect(toastStore.getSnapshot()).toEqual([
    expect.objectContaining({
      message,
      variant: TOAST_VARIANTS.info,
      duration: 0
    })
  ]);
}

describe('unconfirmedDeletion', () => {
  beforeEach(() => {
    toastStore.clearToasts();
    setStoredToken(SESSION_TEST_TOKEN);
  });

  afterEach(() => {
    forgetUnconfirmedDeletion();
  });

  it.each([
    [SESSION_ENDINGS.rejected, DELETION_PROBABLY_REGISTERED],
    [SESSION_ENDINGS.closedInOtherTab, DELETION_MAYBE_REGISTERED]
  ])('explains once a session that ends as %s', (ending, explanation) => {
    rememberUnconfirmedDeletion(SESSION_TEST_TOKEN);
    rememberUnconfirmedDeletion(SESSION_TEST_TOKEN);
    expect(toastStore.getSnapshot()).toEqual([]);

    notifySessionEnded(ending);
    notifySessionEnded(ending);

    expectSingleExplanation(explanation);
  });

  it.each([
    ['no session is left', SESSION_TEST_TOKEN, null],
    ['another session is open', SESSION_TEST_TOKEN, OTHER_SESSION_TEST_TOKEN],
    ['the request had no session', null, SESSION_TEST_TOKEN]
  ])('explains at once when %s', (_case, sentToken, storedToken) => {
    clearStoredToken();
    if (storedToken) setStoredToken(storedToken);

    rememberUnconfirmedDeletion(sentToken);
    rememberUnconfirmedDeletion(sentToken);

    expectSingleExplanation(DELETION_MAYBE_REGISTERED);
  });

  it('forgets the attempt when the session is closed', () => {
    rememberUnconfirmedDeletion(SESSION_TEST_TOKEN);

    notifySessionEnded(SESSION_ENDINGS.closed);
    notifySessionEnded(SESSION_ENDINGS.rejected);

    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('does not explain a forgotten attempt', () => {
    rememberUnconfirmedDeletion(SESSION_TEST_TOKEN);
    forgetUnconfirmedDeletion();

    notifySessionEnded(SESSION_ENDINGS.rejected);

    expect(toastStore.getSnapshot()).toEqual([]);
  });
});
