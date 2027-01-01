interface Identified {
  readonly id: string;
}

export function bedIdByCropOf(
  ...groups: readonly ReadonlyMap<string, readonly Identified[]>[]
): ReadonlyMap<string, string> {
  return new Map(
    groups.flatMap((cropsByBed) =>
      [...cropsByBed].flatMap(([bedId, crops]) =>
        crops.map(({ id }): [string, string] => [id, bedId])
      )
    )
  );
}

export function withinOneBed(
  previous: ReadonlySet<string>,
  next: ReadonlySet<string>,
  bedIdByCrop: ReadonlyMap<string, string>
): ReadonlySet<string> {
  const lastAdded = [...next].findLast((id) => !previous.has(id));
  if (lastAdded === undefined) return next;
  const bedId = bedIdByCrop.get(lastAdded);
  const kept = [...next].filter((id) => bedIdByCrop.get(id) === bedId);
  return kept.length === next.size ? next : new Set(kept);
}
