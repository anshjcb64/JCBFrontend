'use client';

import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { MoneyFields, emptyMoney, toMoneyInput } from '@/components/forms/MoneyFields';
import { moneyColumns, voidColumn } from '@/components/forms/columns';
import { useVoidDialog } from '@/components/forms/useVoidDialog';
import { Button, DataTable, DateField, FilterBar, FormModal, NumberField, PageHeader, SearchInput, SelectField, StatCard, TextField, pagingOf, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useDriverOptions, useVehicleOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, toNumber, toOptionalNumber, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { LOOKUPS, PERMISSIONS } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { FuelPurchase } from '@/types/api';

function FuelModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { vehicles, options: vehicleOptions } = useVehicleOptions();
  const { drivers, options: driverOptions } = useDriverOptions();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({ vehicleId: '', driverId: '', fuelTypeCode: '', litres: '', ratePerLitre: '', odometerReading: '', vendor: '', money: emptyMoney() });
  const total = toNumber(v.litres) * toNumber(v.ratePerLitre);

  const pickVehicle = (id: string) => {
    set('vehicleId', id);
    const vehicle = vehicles.find((x) => x.id === id);
    if (vehicle) set('odometerReading', String(vehicle.currentOdometer));
    const driver = drivers.find((d) => d.assignedVehicleId === id);
    if (driver) set('driverId', driver.id);
  };

  return (
    <FormModal open size="lg" title="Record fuel purchase" submitLabel="Save purchase" pending={pending} onClose={onClose}
      onSubmit={async () => {
        const { amount: _amount, ...money } = toMoneyInput(v.money);
        const body = {
          ...money, vehicleId: v.vehicleId, driverId: blankToUndefined(v.driverId), fuelTypeCode: v.fuelTypeCode, litres: toNumber(v.litres),
          ratePerLitre: toNumber(v.ratePerLitre), odometerReading: toOptionalNumber(v.odometerReading), vendor: blankToUndefined(v.vendor),
        };
        if (await run(() => api.fuelPurchases.create(body), { success: 'Fuel purchase saved', failure: 'Could not save purchase' })) onSaved();
      }}>
      <div className="form-grid">
        <SelectField label="Vehicle" required placeholder="Choose…" options={vehicleOptions} value={v.vehicleId} onChange={pickVehicle} />
        <SelectField label="Fuel type" required placeholder="Choose…" options={ref.options(LOOKUPS.fuelType)} value={v.fuelTypeCode} onChange={(x) => set('fuelTypeCode', x)} />
        <NumberField label="Litres" required min={0.001} value={v.litres} onChange={(x) => set('litres', x)} />
        <NumberField label="Rate per litre" required min={0.01} value={v.ratePerLitre} onChange={(x) => set('ratePerLitre', x)} />
        <NumberField label="Odometer" value={v.odometerReading} onChange={(x) => set('odometerReading', x)} />
        <SelectField label="Driver" placeholder="None" options={driverOptions} value={v.driverId} onChange={(x) => set('driverId', x)} />
      </div>
      <div className="callout callout-danger">
        <span className="muted small">Total cost</span>
        <span className="callout-value text-danger">{ref.money(total)}</span>
      </div>
      <TextField label="Fuel station / vendor" maxLength={150} value={v.vendor} onChange={(x) => set('vendor', x)} />
      <MoneyFields value={v.money} onChange={(m) => set('money', m)} showAmount={false} />
    </FormModal>
  );
}

export default function FuelPage() {
  usePageTitle('Fuel');
  const ref = useReference();
  const { can } = useAuth();
  const { options: vehicleOptions } = useVehicleOptions();
  const list = usePagedList((q, s) => api.fuelPurchases.list(q, s), { vehicleId: '', from: '', to: '' });
  const [adding, setAdding] = useState(false);
  const { openVoid, voidDialog } = useVoidDialog({
    title: 'Void fuel purchase?', message: 'The purchase and its ledger outflow are cancelled.', cancel: api.fuelPurchases.cancel, onDone: list.reload,
  });

  const columns: Column<FuelPurchase>[] = [
    { header: 'Vehicle', cell: (f) => <span className="strong">{f.vehicleRegistration}</span>, csv: (f) => f.vehicleRegistration },
    { header: 'Fuel', cell: (f) => ref.label(LOOKUPS.fuelType, f.fuelTypeCode), csv: (f) => ref.label(LOOKUPS.fuelType, f.fuelTypeCode) },
    { header: 'Litres', align: 'right', cell: (f) => ref.number(f.litres), csv: (f) => f.litres },
    { header: 'Rate', align: 'right', cell: (f) => ref.money(f.ratePerLitre), csv: (f) => f.ratePerLitre },
    { header: 'Odometer', align: 'right', cell: (f) => (f.odometerReading != null ? ref.number(f.odometerReading) : '—'), csv: (f) => f.odometerReading ?? '' },
    { header: 'Driver', cell: (f) => f.driverName ?? '—', csv: (f) => f.driverName ?? '' },
    { header: 'Vendor', cell: (f) => <span className="muted">{f.vendor ?? '—'}</span>, csv: (f) => f.vendor ?? '' },
    ...moneyColumns<FuelPurchase>((f) => f.money, ref),
    ...(can(PERMISSIONS.recordsVoid) ? [voidColumn<FuelPurchase>((f) => f.money.isCancelled, (f) => f.id, openVoid)] : []),
  ];

  const s = list.data?.summary;
  return (
    <div className="page">
      <PageHeader title="Fuel" subtitle="Fuel purchases, odometer readings and their ledger entries"
        actions={<>
          <ExportButton fileName="fuel_purchases" columns={columns} rows={list.data?.items} />
          {can(PERMISSIONS.operationsWrite) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setAdding(true)}>Record purchase</Button>}
        </>} />
      {s && (
        <div className="stat-grid">
          <StatCard title="Litres" value={ref.number(s.litres)} tone="warning" />
          <StatCard title="Cost" value={ref.money(s.cost)} tone="danger" />
          <StatCard title="Average rate" value={ref.money(s.averageRate)} subtitle="per litre" />
        </div>
      )}
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Vehicle, driver or vendor" />
        <SelectField label="Vehicle" placeholder="All vehicles" options={vehicleOptions} value={list.filters.vehicleId} onChange={(x) => list.setFilter('vehicleId', x)} />
        <DateField label="From" value={list.filters.from} onChange={(x) => list.setFilter('from', x)} />
        <DateField label="To" value={list.filters.to} onChange={(x) => list.setFilter('to', x)} />
      </FilterBar>
      <DataTable columns={columns} rows={list.data?.items} rowKey={(f) => f.id} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No fuel purchases in this view." paging={pagingOf(list)} />
      {adding && <FuelModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); list.reload(); }} />}
      {voidDialog}
    </div>
  );
}
