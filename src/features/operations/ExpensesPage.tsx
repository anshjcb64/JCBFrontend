'use client';

import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { MoneyFields, emptyMoney, toMoneyInput } from '@/components/forms/MoneyFields';
import { moneyColumns, voidColumn } from '@/components/forms/columns';
import { useVoidDialog } from '@/components/forms/useVoidDialog';
import { Button, DataTable, DateField, FilterBar, FormModal, PageHeader, SearchInput, SelectField, StatCard, TabBar, TextField, pagingOf, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useExpenseCategoryOptions, useSiteOptions, useVehicleOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { PERMISSIONS, SCHEMA_VALUES } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { GeneralExpense, OfficialExpense, VehicleExpense } from '@/types/api';

type Kind = 'vehicle' | 'official' | 'general';

function ExpenseModal({ kind, onClose, onSaved }: { kind: Kind; onClose: () => void; onSaved: () => void }) {
  const { options: vehicleOptions } = useVehicleOptions();
  const { options: siteOptions } = useSiteOptions();
  const vehicleCategories = useExpenseCategoryOptions(SCHEMA_VALUES.expenseGroupVehicle);
  const generalCategories = useExpenseCategoryOptions(SCHEMA_VALUES.expenseGroupGeneral);
  const { run, pending } = useAction();
  const { values: v, set } = useForm({
    vehicleId: '', siteId: '', expenseCategoryId: '', vendor: '', authority: '', purpose: '', receiptNumber: '', description: '', money: emptyMoney(),
  });

  const submit = async () => {
    const money = toMoneyInput(v.money);
    const action = {
      vehicle: () => api.vehicleExpenses.create({ ...money, vehicleId: v.vehicleId, expenseCategoryId: Number(v.expenseCategoryId), vendor: blankToUndefined(v.vendor) }),
      official: () => api.officialExpenses.create({ ...money, authority: v.authority.trim(), purpose: v.purpose.trim(), receiptNumber: blankToUndefined(v.receiptNumber),
        vehicleId: blankToUndefined(v.vehicleId), siteId: blankToUndefined(v.siteId) }),
      general: () => api.generalExpenses.create({ ...money, expenseCategoryId: Number(v.expenseCategoryId), description: blankToUndefined(v.description) }),
    }[kind];
    if (await run(action, { success: 'Expense recorded', failure: 'Could not record expense' })) onSaved();
  };

  const titles: Record<Kind, string> = { vehicle: 'Record vehicle expense', official: 'Record official fee', general: 'Record general expense' };
  return (
    <FormModal open size="lg" title={titles[kind]} subtitle="Recorded in the cash/bank ledger" submitLabel="Save expense" pending={pending} onClose={onClose} onSubmit={submit}>
      <div className="form-grid">
        {kind === 'vehicle' && <>
          <SelectField label="Vehicle" required placeholder="Choose…" options={vehicleOptions} value={v.vehicleId} onChange={(x) => set('vehicleId', x)} />
          <SelectField label="Category" required placeholder="Choose…" options={vehicleCategories} value={v.expenseCategoryId} onChange={(x) => set('expenseCategoryId', x)} />
          <TextField label="Workshop / vendor" maxLength={150} value={v.vendor} onChange={(x) => set('vendor', x)} />
        </>}
        {kind === 'official' && <>
          <TextField label="Authority / department" required maxLength={120} value={v.authority} onChange={(x) => set('authority', x)} />
          <TextField label="Purpose" required maxLength={250} value={v.purpose} onChange={(x) => set('purpose', x)} />
          <TextField label="Receipt / challan no." maxLength={100} value={v.receiptNumber} onChange={(x) => set('receiptNumber', x)} />
          <SelectField label="Vehicle" placeholder="None" options={vehicleOptions} value={v.vehicleId} onChange={(x) => set('vehicleId', x)} />
          <SelectField label="Site" placeholder="None" options={siteOptions} value={v.siteId} onChange={(x) => set('siteId', x)} />
        </>}
        {kind === 'general' && <>
          <SelectField label="Category" required placeholder="Choose…" options={generalCategories} value={v.expenseCategoryId} onChange={(x) => set('expenseCategoryId', x)} />
          <TextField label="Description" maxLength={300} value={v.description} onChange={(x) => set('description', x)} />
        </>}
      </div>
      <MoneyFields value={v.money} onChange={(m) => set('money', m)} />
    </FormModal>
  );
}

export default function ExpensesPage() {
  usePageTitle('Expenses');
  const ref = useReference();
  const { can } = useAuth();
  const [tab, setTab] = useState<Kind>('vehicle');
  const [adding, setAdding] = useState(false);
  const filters = { from: '', to: '' };
  const lists = {
    vehicle: usePagedList((q, s) => api.vehicleExpenses.list(q, s), filters, tab === 'vehicle'),
    official: usePagedList((q, s) => api.officialExpenses.list(q, s), filters, tab === 'official'),
    general: usePagedList((q, s) => api.generalExpenses.list(q, s), filters, tab === 'general'),
  };
  const list = lists[tab];
  const cancels = { vehicle: api.vehicleExpenses.cancel, official: api.officialExpenses.cancel, general: api.generalExpenses.cancel };
  const { openVoid, voidDialog } = useVoidDialog({
    title: 'Void expense?', message: 'The expense and its ledger outflow are cancelled.', cancel: (id, reason) => cancels[tab](id, reason), onDone: list.reload,
  });
  const canVoid = can(PERMISSIONS.recordsVoid);

  const vehicleColumns: Column<VehicleExpense>[] = [
    { header: 'Vehicle', cell: (e) => <span className="strong">{e.vehicleRegistration}</span>, csv: (e) => e.vehicleRegistration },
    { header: 'Category', cell: (e) => e.categoryName, csv: (e) => e.categoryName },
    { header: 'Vendor', cell: (e) => <span className="muted">{e.vendor ?? '—'}</span>, csv: (e) => e.vendor ?? '' },
    ...moneyColumns<VehicleExpense>((e) => e.money, ref),
    ...(canVoid ? [voidColumn<VehicleExpense>((e) => e.money.isCancelled, (e) => e.id, openVoid)] : []),
  ];
  const officialColumns: Column<OfficialExpense>[] = [
    { header: 'Authority', cell: (e) => <span className="strong">{e.authority}</span>, csv: (e) => e.authority },
    { header: 'Purpose', cell: (e) => e.purpose, csv: (e) => e.purpose },
    { header: 'Receipt', cell: (e) => e.receiptNumber ?? '—', csv: (e) => e.receiptNumber ?? '' },
    { header: 'Vehicle / site', cell: (e) => <span className="muted">{[e.vehicleRegistration, e.siteName].filter(Boolean).join(' · ') || '—'}</span>, csv: (e) => [e.vehicleRegistration, e.siteName].filter(Boolean).join(' / ') },
    ...moneyColumns<OfficialExpense>((e) => e.money, ref),
    ...(canVoid ? [voidColumn<OfficialExpense>((e) => e.money.isCancelled, (e) => e.id, openVoid)] : []),
  ];
  const generalColumns: Column<GeneralExpense>[] = [
    { header: 'Category', cell: (e) => <span className="strong">{e.categoryName}</span>, csv: (e) => e.categoryName },
    { header: 'Description', cell: (e) => e.description ?? '—', csv: (e) => e.description ?? '' },
    ...moneyColumns<GeneralExpense>((e) => e.money, ref),
    ...(canVoid ? [voidColumn<GeneralExpense>((e) => e.money.isCancelled, (e) => e.id, openVoid)] : []),
  ];

  const tabs = [
    { key: 'vehicle' as const, label: 'Vehicle expenses' },
    { key: 'official' as const, label: 'Official fees' },
    { key: 'general' as const, label: 'General overheads' },
  ];

  const table = {
    vehicle: <DataTable columns={vehicleColumns} rows={lists.vehicle.data?.items} rowKey={(e) => e.id} loading={lists.vehicle.loading} error={lists.vehicle.error}
      onRetry={lists.vehicle.reload} emptyMessage="No vehicle expenses in this view." paging={pagingOf(lists.vehicle)} />,
    official: <DataTable columns={officialColumns} rows={lists.official.data?.items} rowKey={(e) => e.id} loading={lists.official.loading} error={lists.official.error}
      onRetry={lists.official.reload} emptyMessage="No official fees in this view." paging={pagingOf(lists.official)} />,
    general: <DataTable columns={generalColumns} rows={lists.general.data?.items} rowKey={(e) => e.id} loading={lists.general.loading} error={lists.general.error}
      onRetry={lists.general.reload} emptyMessage="No general expenses in this view." paging={pagingOf(lists.general)} />,
  }[tab];

  const exportButton = {
    vehicle: <ExportButton fileName="vehicle_expenses" columns={vehicleColumns} rows={lists.vehicle.data?.items} />,
    official: <ExportButton fileName="official_expenses" columns={officialColumns} rows={lists.official.data?.items} />,
    general: <ExportButton fileName="general_expenses" columns={generalColumns} rows={lists.general.data?.items} />,
  }[tab];

  return (
    <div className="page">
      <PageHeader title="Expenses" subtitle="Vehicle running costs, official fees and business overheads"
        actions={<>
          {exportButton}
          {can(PERMISSIONS.operationsWrite) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setAdding(true)}>Record expense</Button>}
        </>} />
      <TabBar tabs={tabs} active={tab} onChange={setTab} />
      {list.data && (
        <div className="stat-grid">
          <StatCard title="Total in view" value={ref.money(list.data.summary.totalAmount)} subtitle={`${list.data.summary.count} active records`} tone="danger" />
        </div>
      )}
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search this list" />
        <DateField label="From" value={list.filters.from} onChange={(x) => list.setFilter('from', x)} />
        <DateField label="To" value={list.filters.to} onChange={(x) => list.setFilter('to', x)} />
      </FilterBar>
      {table}
      {adding && <ExpenseModal kind={tab} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); list.reload(); }} />}
      {voidDialog}
    </div>
  );
}
