'use client';

import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { voidColumn } from '@/components/forms/columns';
import { useVoidDialog } from '@/components/forms/useVoidDialog';
import { Badge, Button, DataTable, DateField, FilterBar, FormModal, NumberField, PageHeader, RecordStateBadge, SearchInput, SelectField, StatCard, TextField, pagingOf, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useDriverOptions, useSiteOptions, useVehicleOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, toNumber, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { LOOKUPS, PERMISSIONS } from '@/lib/contract';
import { today } from '@/lib/dates';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { Trip } from '@/types/api';

function LogTripModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { sites, options: siteOptions } = useSiteOptions();
  const { drivers, options: driverOptions } = useDriverOptions();
  const { options: vehicleOptions } = useVehicleOptions();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({ tripDate: today(), shiftCode: '', siteId: '', driverId: '', vehicleId: '', chakkarCount: '', notes: '' });
  const rate = sites.find((s) => s.id === v.siteId)?.currentRate;

  return (
    <FormModal open title="Log trip" subtitle="Billed at the site rate in effect on the trip date" submitLabel="Log trip" pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = { ...v, chakkarCount: toNumber(v.chakkarCount), notes: blankToUndefined(v.notes) };
        if (await run(() => api.trips.create(body), { success: 'Trip logged', failure: 'Could not log trip' })) onSaved();
      }}>
      <div className="form-grid">
        <DateField label="Trip date" required max={today()} value={v.tripDate} onChange={(x) => set('tripDate', x)} />
        <SelectField label="Shift" required placeholder="Choose…" options={ref.options(LOOKUPS.shift)} value={v.shiftCode} onChange={(x) => set('shiftCode', x)} />
        <SelectField label="Site" required placeholder="Choose…" options={siteOptions} value={v.siteId} onChange={(x) => set('siteId', x)} />
        <SelectField label="Driver" required placeholder="Choose…" options={driverOptions} value={v.driverId}
          onChange={(x) => { set('driverId', x); const assigned = drivers.find((d) => d.id === x)?.assignedVehicleId; if (assigned) set('vehicleId', assigned); }} />
        <SelectField label="Vehicle" required placeholder="Choose…" options={vehicleOptions} value={v.vehicleId} onChange={(x) => set('vehicleId', x)} />
        <NumberField label="Chakkars" required min={1} step={1} value={v.chakkarCount} onChange={(x) => set('chakkarCount', x)} />
      </div>
      {rate != null && (
        <div className="callout callout-success">
          <span className="muted small">Current site rate {ref.money(rate)} × {v.chakkarCount || 0}</span>
          <span className="callout-value text-success">{ref.money(rate * toNumber(v.chakkarCount))}</span>
        </div>
      )}
      <TextField label="Notes" maxLength={500} value={v.notes} onChange={(x) => set('notes', x)} />
    </FormModal>
  );
}

export default function TripsPage() {
  usePageTitle('Trips');
  const ref = useReference();
  const { can } = useAuth();
  const { options: vehicleOptions } = useVehicleOptions();
  const { options: driverOptions } = useDriverOptions();
  const { options: siteOptions } = useSiteOptions();
  const list = usePagedList((q, s) => api.trips.list(q, s), { from: '', to: '', vehicleId: '', driverId: '', siteId: '', shiftCode: '' });
  const [logging, setLogging] = useState(false);
  const { openVoid, voidDialog } = useVoidDialog({
    title: 'Void trip?', message: 'The trip is excluded from billing, site progress and reports.', cancel: api.trips.cancel, onDone: list.reload,
  });

  const columns: Column<Trip>[] = [
    { header: 'Date', cell: (t) => ref.date(t.tripDate), csv: (t) => t.tripDate },
    { header: 'Shift', cell: (t) => <Badge tone="info">{ref.label(LOOKUPS.shift, t.shiftCode)}</Badge>, csv: (t) => ref.label(LOOKUPS.shift, t.shiftCode) },
    { header: 'Vehicle', cell: (t) => <span className="strong">{t.vehicleRegistration}</span>, csv: (t) => t.vehicleRegistration },
    { header: 'Driver', cell: (t) => t.driverName, csv: (t) => t.driverName },
    { header: 'Site / customer', cell: (t) => <><div>{t.siteName}</div><div className="muted small">{t.customerName}</div></>, csv: (t) => `${t.siteName} / ${t.customerName}` },
    { header: 'Chakkars', align: 'right', cell: (t) => t.chakkarCount, csv: (t) => t.chakkarCount },
    { header: 'Rate', align: 'right', cell: (t) => ref.money(t.applicableRate), csv: (t) => t.applicableRate },
    { header: 'Amount', align: 'right', cell: (t) => <span className="strong text-success">{ref.money(t.totalAmount)}</span>, csv: (t) => t.totalAmount },
    { header: 'Status', cell: (t) => <span title={t.cancellationReason ?? undefined}><RecordStateBadge cancelled={t.isCancelled} /></span>, csv: (t) => (t.isCancelled ? 'Cancelled' : 'Active') },
    ...(can(PERMISSIONS.recordsVoid) ? [voidColumn<Trip>((t) => t.isCancelled, (t) => t.id, openVoid)] : []),
  ];

  const s = list.data?.summary;
  return (
    <div className="page">
      <PageHeader title="Trips / Chakkar" subtitle="Daily trip logs billed at historical site rates"
        actions={<>
          <ExportButton fileName="trips" columns={columns} rows={list.data?.items} />
          {can(PERMISSIONS.operationsWrite) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setLogging(true)}>Log trip</Button>}
        </>} />
      {s && (
        <div className="stat-grid">
          <StatCard title="Trips" value={ref.number(s.count)} />
          <StatCard title="Chakkars" value={ref.number(s.chakkars)} tone="warning" />
          <StatCard title="Revenue" value={ref.money(s.revenue)} tone="success" />
        </div>
      )}
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Vehicle, driver, site or customer" />
        <DateField label="From" value={list.filters.from} onChange={(x) => list.setFilter('from', x)} />
        <DateField label="To" value={list.filters.to} onChange={(x) => list.setFilter('to', x)} />
        <SelectField label="Vehicle" placeholder="All" options={vehicleOptions} value={list.filters.vehicleId} onChange={(x) => list.setFilter('vehicleId', x)} />
        <SelectField label="Driver" placeholder="All" options={driverOptions} value={list.filters.driverId} onChange={(x) => list.setFilter('driverId', x)} />
        <SelectField label="Site" placeholder="All" options={siteOptions} value={list.filters.siteId} onChange={(x) => list.setFilter('siteId', x)} />
        <SelectField label="Shift" placeholder="All" options={ref.options(LOOKUPS.shift)} value={list.filters.shiftCode} onChange={(x) => list.setFilter('shiftCode', x)} />
      </FilterBar>
      <DataTable columns={columns} rows={list.data?.items} rowKey={(t) => t.id} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No trips match these filters." paging={pagingOf(list)} />
      {logging && <LogTripModal onClose={() => setLogging(false)} onSaved={() => { setLogging(false); list.reload(); }} />}
      {voidDialog}
    </div>
  );
}
