import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/** Voided/active state shared by every cancellable record. */
export function RecordStateBadge({ cancelled }: { cancelled: boolean }) {
  return <Badge tone={cancelled ? 'danger' : 'success'}>{cancelled ? 'Cancelled' : 'Active'}</Badge>;
}
