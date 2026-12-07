import type { AttentionView } from './outlookValueViews';

export interface OutlookOrderable {
  readonly slug: string;
  readonly name: string;
  readonly attention: AttentionView;
}

export interface AttentionGroups<T> {
  readonly prominent: readonly T[];
  readonly quiet: readonly T[];
  readonly unrated: readonly T[];
}

const ATTENTION_RANK: Record<AttentionView, number> = {
  now: 0,
  soon: 1,
  watch: 2,
  none: 3,
  unknown: 4
};

const PROMINENT_ATTENTIONS: ReadonlySet<AttentionView> = new Set([
  'now',
  'soon',
  'watch'
]);

const NAME_COLLATOR = new Intl.Collator('es', { sensitivity: 'base' });

function compareSlugs(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function compareOrderables(
  left: OutlookOrderable,
  right: OutlookOrderable
): number {
  return (
    ATTENTION_RANK[left.attention] - ATTENTION_RANK[right.attention] ||
    NAME_COLLATOR.compare(left.name, right.name) ||
    compareSlugs(left.slug, right.slug)
  );
}

export function groupByAttention<T extends OutlookOrderable>(
  items: readonly T[]
): AttentionGroups<T> {
  const ordered = items.toSorted(compareOrderables);
  return {
    prominent: ordered.filter((item) =>
      PROMINENT_ATTENTIONS.has(item.attention)
    ),
    quiet: ordered.filter((item) => item.attention === 'none'),
    unrated: ordered.filter((item) => item.attention === 'unknown')
  };
}
