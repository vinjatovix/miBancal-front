import type { JSX } from 'react';

import './pendingCount.css';

export interface PendingCountProps {
  readonly count: number;
}

export default function PendingCount({
  count
}: PendingCountProps): JSX.Element {
  return <span className="pending-count">{count}</span>;
}
