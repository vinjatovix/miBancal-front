export interface PendingChanges {
  readonly created: { readonly length: number };
  readonly moved: { readonly size: number };
  readonly removals: { readonly size: number };
  readonly statusChanges: { readonly size: number };
  readonly corrections: { readonly size: number };
}

export function countPendingChanges({
  created,
  moved,
  removals,
  statusChanges,
  corrections
}: PendingChanges): number {
  return (
    created.length +
    moved.size +
    removals.size +
    statusChanges.size +
    corrections.size
  );
}
