import { vi } from 'vitest';

import {
  createBaseSessionSyncMessage,
  SESSION_SYNC_STORAGE_KEY,
  type SessionSyncMessage
} from '../../src/shared/auth/sessionSync';

type OtherTabMessage = SessionSyncMessage extends infer Message
  ? Message extends SessionSyncMessage
    ? Omit<Message, 'eventId' | 'timestamp'>
    : never
  : never;

export function receiveFromOtherTab(message: OtherTabMessage): void {
  window.dispatchEvent(
    new StorageEvent('storage', {
      key: SESSION_SYNC_STORAGE_KEY,
      newValue: JSON.stringify({
        ...createBaseSessionSyncMessage(),
        ...message
      })
    })
  );
}

export function recordMessagesToOtherTabs(): SessionSyncMessage[] {
  const messages: SessionSyncMessage[] = [];
  const setItem = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
    this: Storage,
    key,
    value
  ) {
    if (key === SESSION_SYNC_STORAGE_KEY) messages.push(JSON.parse(value));
    setItem.call(this, key, value);
  });
  return messages;
}
