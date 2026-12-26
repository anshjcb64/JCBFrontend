'use client';

import { Printer } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { Badge, Button, DataTable, DateField, ErrorBanner, FilterBar, PageHeader, SearchInput, SelectField, StatCard, pagingOf, type Column } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import { SCHEMA_VALUES } from '@/lib/contract';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { LedgerEntry } from '@/types/api';

export default function LedgerPage() {
  usePageTitle('Cash & Bank Ledger');
  const ref = useReference();
  const position = useQuery((s) => api.ledger.position(s), 'position');
  const list = usePagedList((q, s) => api.ledger.list(q, s), { from: '', to: '', paymentModeCode: '', transactionTypeCode: '', direction: '' });
  const modes = (ref.data?.paymentModes ?? []).map((m) => ({ value: m.code, label: m.label }));
  const types = (ref.data?.transactionTypes ?? []).map((t) => ({ value: t.code, label: t.label }));
  const directions = [
    { value: SCHEMA_VALUES.directionIn, label: 'Money in' },
    { value: SCHEMA_VALUES.directionOut, label: 'Money out' },
  ];

  const columns: Column<LedgerEntry>[] = [
    { header: 'Date', cell: (l) => ref.date(l.date), csv: (l) => l.date },
    { header: 'Type', cell: (l) => ref.transactionTypeLabel(l.transactionTypeCode), csv: (l) => ref.transactionTypeLabel(l.transactionTypeCode) },
    { header: 'Counterparty', cell: (l) => l.counterparty ?? '—', csv: (l) => l.counterparty ?? '' },
    { header: 'Mode', cell: (l) => <Badge tone="info">{ref.paymentModeLabel(l.paymentModeCode)}</Badge>, csv: (l) => ref.paymentModeLabel(l.paymentModeCode) },
    { header: 'Account', cell: (l) => l.settlementAccount, csv: (l) => l.settlementAccount },
    { header: 'Reference', cell: (l) => <span className="muted">{l.referenceNumber ?? '—'}</span>, csv: (l) => l.referenceNumber ?? '' },
    { header: 'Amount', align: 'right', cell: (l) => <span className={`strong ${l.signedAmount >= 0 ? 'text-success' : 'text-danger'}`}>{ref.money(l.signedAmount)}</span>, csv: (l) => l.signedAmount },
  ];

  const p = position.data;
  return (
    <div className="page">
      <PageHeader title="Cash & Bank Ledger" subtitle="Every money movement, with current receivables and payables"
        actions={<>
          <Button variant="outline" size="sm" icon={<Printer size={16} />} onClick={() => window.print()}>Print</Button>
          <ExportButton fileName="ledger" columns={columns} rows={list.data?.items} />
        </>} />
      {position.error && <ErrorBanner message={position.error} onRetry={position.reload} />}
      {p && (
        <div className="stat-grid">
          {p.liquidity.map((l) => <StatCard key={l.settlementAccount} title={`${l.settlementAccount} balance`} value={ref.money(l.balance)} tone="success" />)}
          <StatCard title="Customer receivable" value={ref.money(p.customerReceivable)} tone="warning" />
          <StatCard title="Driver net wages" value={ref.money(p.driverNetWages)} subtitle={`Advances paid ${ref.money(p.driverAdvancesPaid)}`} tone="danger" />
          <StatCard title="Rental owners payable" value={ref.money(p.rentalPayable)} tone="danger" />
        </div>
      )}
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Counterparty or reference" />
        <DateField label="From" value={list.filters.from} onChange={(x) => list.setFilter('from', x)} />
        <DateField label="To" value={list.filters.to} onChange={(x) => list.setFilter('to', x)} />
        <SelectField label="Type" placeholder="All types" options={types} value={list.filters.transactionTypeCode} onChange={(x) => list.setFilter('transactionTypeCode', x)} />
        <SelectField label="Mode" placeholder="All modes" options={modes} value={list.filters.paymentModeCode} onChange={(x) => list.setFilter('paymentModeCode', x)} />
        <SelectField label="Direction" placeholder="Both" options={directions} value={list.filters.direction} onChange={(x) => list.setFilter('direction', x)} />
      </FilterBar>
      {list.data && (
        <div className="stat-grid">
          <StatCard title="Money in (filtered)" value={ref.money(list.data.summary.moneyIn)} tone="success" />
          <StatCard title="Money out (filtered)" value={ref.money(list.data.summary.moneyOut)} tone="danger" />
          <StatCard title="Net (filtered)" value={ref.money(list.data.summary.net)} />
        </div>
      )}
      <DataTable columns={columns} rows={list.data?.items} rowKey={(l) => l.id} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No ledger entries in this view." paging={pagingOf(list)} />
    </div>
  );
}
