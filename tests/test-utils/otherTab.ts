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
