'use client';

import { Ban } from 'lucide-react';
import { Button, RecordStateBadge, type Column } from '@/components/ui';
import type { Money } from '@/types/api';

type Formatters = { money: (v?: number | null) => string; date: (v?: string | null) => string; paymentModeLabel: (c?: string | null) => string };

/** Standard date / amount / mode / reference / state columns for any row carrying a Money object. */
export function moneyColumns<T>(money: (row: T) => Money, f: Formatters): Column<T>[] {
  return [
    { header: 'Date', cell: (r) => f.date(money(r).date), csv: (r) => money(r).date },
    { header: 'Amount', align: 'right', cell: (r) => <span className="strong">{f.money(money(r).amount)}</span>, csv: (r) => money(r).amount },
    { header: 'Mode', cell: (r) => f.paymentModeLabel(money(r).paymentModeCode), csv: (r) => f.paymentModeLabel(money(r).paymentModeCode) },
    { header: 'Reference', cell: (r) => money(r).referenceNumber ?? '—', csv: (r) => money(r).referenceNumber ?? '' },
    {
      header: 'Status',
      cell: (r) => <span title={money(r).cancellationReason ?? undefined}><RecordStateBadge cancelled={money(r).isCancelled} /></span>,
      csv: (r) => (money(r).isCancelled ? `Cancelled: ${money(r).cancellationReason ?? ''}` : 'Active'),
    },
  ];
}

/** "Void" action column shown only to users who may void records. */
export function voidColumn<T>(isCancelled: (row: T) => boolean, id: (row: T) => string, onVoid: (id: string) => void): Column<T> {
  return {
    header: 'Actions',
    cell: (r) => (isCancelled(r) ? null : <Button variant="danger" size="sm" icon={<Ban size={14} />} onClick={() => onVoid(id(r))}>Void</Button>),
  };
}
