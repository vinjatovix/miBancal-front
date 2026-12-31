export interface CropFieldLock {
  readonly reason: string;
  readonly keepsFocus: boolean;
}

interface ControlLock {
  readonly disabled: boolean;
  readonly readOnly: boolean;
}

export function controlLockOf(lock: CropFieldLock | undefined): ControlLock {
  const keepsFocus = lock?.keepsFocus ?? false;
  return { disabled: lock !== undefined && !keepsFocus, readOnly: keepsFocus };
}
