const LEGACY_SESSION_TRANSFER_PREFIX = 'session_transfer_';

export function purgeLegacySessionTransferEntries(): void {
  try {
    const legacyKeys = Object.keys(localStorage).filter((key) =>
      key.startsWith(LEGACY_SESSION_TRANSFER_PREFIX)
    );
    for (const key of legacyKeys) {
      localStorage.removeItem(key);
    }
  } catch {
    return;
  }
}
