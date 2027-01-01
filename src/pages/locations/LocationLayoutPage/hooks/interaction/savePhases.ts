export const SAVE_PHASES = {
  idle: 'idle',
  saving: 'saving',
  savedReloading: 'savedReloading',
  savedAwaitingReload: 'savedAwaitingReload',
  failedAwaitingReload: 'failedAwaitingReload'
} as const;

export type SavePhase = (typeof SAVE_PHASES)[keyof typeof SAVE_PHASES];

const PHASES_IN_PROGRESS: ReadonlySet<SavePhase> = new Set([
  SAVE_PHASES.saving,
  SAVE_PHASES.savedReloading
]);

export function isSaveInProgress(phase: SavePhase): boolean {
  return PHASES_IN_PROGRESS.has(phase);
}
