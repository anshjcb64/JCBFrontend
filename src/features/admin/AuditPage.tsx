'use client';

import { ExportButton } from '@/components/forms/ExportButton';
import { Badge, DataTable, DateField, FilterBar, PageHeader, SearchInput, SelectField, pagingOf, type Column } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { LOOKUPS } from '@/lib/contract';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { AuditLog } from '@/types/api';

const summarize = (json?: string | null) => (json ? json.replace(/[{}"]/g, '').replace(/,/g, ', ') : '—');

export default function AuditPage() {
  usePageTitle('Audit Trail');
  const ref = useReference();
  const list = usePagedList((q, s) => api.auditLogs.list(q, s), { moduleCode: '', actionCode: '', from: '', to: '' });

  const columns: Column<AuditLog>[] = [
    { header: 'When', cell: (l) => <span className="small">{ref.dateTime(l.occurredAt)}</span>, csv: (l) => l.occurredAt },
    { header: 'Actor', cell: (l) => l.actorName ?? <span className="muted">System</span>, csv: (l) => l.actorName ?? 'System' },
    { header: 'Module', cell: (l) => <Badge tone="info">{ref.label(LOOKUPS.auditModule, l.moduleCode)}</Badge>, csv: (l) => ref.label(LOOKUPS.auditModule, l.moduleCode) },
    { header: 'Action', cell: (l) => <Badge>{ref.label(LOOKUPS.auditAction, l.actionCode)}</Badge>, csv: (l) => ref.label(LOOKUPS.auditAction, l.actionCode) },
    { header: 'Before', cell: (l) => <span className="muted small">{summarize(l.oldValue)}</span>, csv: (l) => l.oldValue ?? '' },
    { header: 'After', cell: (l) => <span className="small">{summarize(l.newValue)}</span>, csv: (l) => l.newValue ?? '' },
  ];

  return (
    <div className="page">
      <PageHeader title="Audit Trail" subtitle="Append-only record of every change" actions={<ExportButton fileName="audit_trail" columns={columns} rows={list.data?.items} />} />
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Actor or changed values" />
        <SelectField label="Module" placeholder="All modules" options={ref.options(LOOKUPS.auditModule)} value={list.filters.moduleCode} onChange={(x) => list.setFilter('moduleCode', x)} />
        <SelectField label="Action" placeholder="All actions" options={ref.options(LOOKUPS.auditAction)} value={list.filters.actionCode} onChange={(x) => list.setFilter('actionCode', x)} />
        <DateField label="From" value={list.filters.from} onChange={(x) => list.setFilter('from', x)} />
        <DateField label="To" value={list.filters.to} onChange={(x) => list.setFilter('to', x)} />
      </FilterBar>
      <DataTable columns={columns} rows={list.data?.items} rowKey={(l) => String(l.id)} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No audit entries in this view." paging={pagingOf(list)} />
    </div>
  );
}
