'use client';

import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { MoneyFields, emptyMoney, toMoneyInput } from '@/components/forms/MoneyFields';
import { moneyColumns, voidColumn } from '@/components/forms/columns';
import { useVoidDialog } from '@/components/forms/useVoidDialog';
import { Button, DataTable, DateField, FilterBar, FormModal, PageHeader, SearchInput, SelectField, StatCard, TextField, pagingOf, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useDriverOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { PERMISSIONS } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { DriverAdvance } from '@/types/api';

function DisburseModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { options } = useDriverOptions();
  const { run, pending } = useAction();
  const { values, set } = useForm({ driverId: '', reason: '', money: emptyMoney() });
  return (
    <FormModal open title="Disburse driver advance" subtitle="Recorded in the cash/bank ledger" submitLabel="Disburse" pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = { ...toMoneyInput(values.money), driverId: values.driverId, reason: blankToUndefined(values.reason) };
        if (await run(() => api.driverAdvances.create(body), { success: 'Advance recorded', failure: 'Could not record advance' })) onSaved();
      }}>
      <SelectField label="Driver" required placeholder="Choose…" options={options} value={values.driverId} onChange={(x) => set('driverId', x)} />
      <TextField label="Reason" maxLength={200} value={values.reason} onChange={(x) => set('reason', x)} />
      <MoneyFields value={values.money} onChange={(m) => set('money', m)} />
    </FormModal>
  );
}

export default function AdvancesPage() {
  usePageTitle('Driver Advances');
  const ref = useReference();
  const { can } = useAuth();
  const { options: driverOptions } = useDriverOptions();
  const list = usePagedList((q, s) => api.driverAdvances.list(q, s), { driverId: '', from: '', to: '' });
  const [disbursing, setDisbursing] = useState(false);
  const { openVoid, voidDialog } = useVoidDialog({
    title: 'Void advance?', message: 'The advance and its ledger entry are cancelled. This cannot be undone.',
    cancel: api.driverAdvances.cancel, onDone: list.reload,
  });

  const columns: Column<DriverAdvance>[] = [
    { header: 'Driver', cell: (a) => <span className="strong">{a.driverName}</span>, csv: (a) => a.driverName },
    { header: 'Reason', cell: (a) => <span className="muted">{a.reason ?? '—'}</span>, csv: (a) => a.reason ?? '' },
    ...moneyColumns<DriverAdvance>((a) => a.money, ref),
    ...(can(PERMISSIONS.recordsVoid) ? [voidColumn<DriverAdvance>((a) => a.money.isCancelled, (a) => a.id, openVoid)] : []),
  ];

  return (
    <div className="page">
      <PageHeader title="Driver Advances" subtitle="Advances paid to drivers and their ledger entries"
        actions={<>
          <ExportButton fileName="driver_advances" columns={columns} rows={list.data?.items} />
          {can(PERMISSIONS.operationsWrite) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setDisbursing(true)}>Disburse advance</Button>}
        </>} />
      {list.data && (
        <div className="stat-grid">
          <StatCard title="Advances in view" value={ref.money(list.data.summary.totalAmount)} subtitle={`${list.data.summary.count} active records`} tone="danger" />
        </div>
      )}
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Driver, reason or reference" />
        <SelectField label="Driver" placeholder="All drivers" options={driverOptions} value={list.filters.driverId} onChange={(x) => list.setFilter('driverId', x)} />
        <DateField label="From" value={list.filters.from} onChange={(x) => list.setFilter('from', x)} />
        <DateField label="To" value={list.filters.to} onChange={(x) => list.setFilter('to', x)} />
      </FilterBar>
      <DataTable columns={columns} rows={list.data?.items} rowKey={(a) => a.id} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No advances in this view." paging={pagingOf(list)} />
      {disbursing && <DisburseModal onClose={() => setDisbursing(false)} onSaved={() => { setDisbursing(false); list.reload(); }} />}
      {voidDialog}
    </div>
  );
}
