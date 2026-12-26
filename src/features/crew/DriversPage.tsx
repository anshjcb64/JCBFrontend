'use client';

import { useState } from 'react';
import { Archive, Pencil, PlusCircle } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { RequirePermission } from '@/components/layout/RequirePermission';
import {
  Badge, Button, ConfirmDialog, ContactLink, DataTable, DateField, FilterBar, Fieldset, FormModal, NumberField, PageHeader,
  SearchInput, SelectField, TextField, pagingOf, type Column,
} from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useVehicleOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, toNumber, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { LOOKUPS, PERMISSIONS } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { Driver } from '@/types/api';

function DriverFormModal({ driver, onClose, onSaved }: { driver?: Driver; onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { options: vehicleOptions } = useVehicleOptions();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({
    fullName: driver?.fullName ?? '', mobile: driver?.mobile ?? '', joiningDate: driver?.joiningDate ?? '',
    licenseNumber: driver?.licenseNumber ?? '', licenseExpiry: driver?.licenseExpiry ?? '', address: driver?.address ?? '',
    upiId: driver?.upiId ?? '', assignedVehicleId: driver?.assignedVehicleId ?? '', driverStatusCode: driver?.driverStatusCode ?? '',
    dailyWage: driver?.dailyWage != null ? String(driver.dailyWage) : '', notes: driver?.notes ?? '',
    hasBank: Boolean(driver?.bankAccount), accountHolder: driver?.bankAccount?.accountHolder ?? '', bankName: driver?.bankAccount?.bankName ?? '',
    accountNumber: '', ifsc: driver?.bankAccount?.ifsc ?? '',
  });

  const submit = async () => {
    const body = {
      fullName: v.fullName.trim(), mobile: v.mobile.trim(), joiningDate: blankToUndefined(v.joiningDate),
      licenseNumber: blankToUndefined(v.licenseNumber), licenseExpiry: blankToUndefined(v.licenseExpiry), address: blankToUndefined(v.address),
      upiId: blankToUndefined(v.upiId), assignedVehicleId: blankToUndefined(v.assignedVehicleId), driverStatusCode: blankToUndefined(v.driverStatusCode),
      dailyWage: toNumber(v.dailyWage), notes: blankToUndefined(v.notes),
      bankAccount: v.hasBank ? { accountHolder: v.accountHolder.trim(), bankName: v.bankName.trim(), accountNumber: v.accountNumber.trim(), ifsc: v.ifsc.trim().toUpperCase() } : undefined,
    };
    const ok = await run(() => (driver ? api.drivers.update(driver.id, body) : api.drivers.create(body)),
      { success: driver ? 'Driver updated' : 'Driver added', successDetail: body.fullName, failure: 'Could not save driver' });
    if (ok) onSaved();
  };

  return (
    <FormModal open size="lg" title={driver ? `Edit ${driver.fullName}` : 'Add driver'} submitLabel={driver ? 'Save changes' : 'Add driver'}
      pending={pending} onClose={onClose} onSubmit={submit}>
      <div className="form-grid">
        <TextField label="Full name" required maxLength={120} value={v.fullName} onChange={(x) => set('fullName', x)} />
        <TextField label="Mobile" type="tel" required maxLength={16} value={v.mobile} onChange={(x) => set('mobile', x)} />
        <NumberField label="Daily wage" required value={v.dailyWage} onChange={(x) => set('dailyWage', x)}
          hint={driver ? 'A change applies from tomorrow; past attendance keeps its wage.' : undefined} />
        <DateField label="Joining date" value={v.joiningDate} onChange={(x) => set('joiningDate', x)} />
        <SelectField label="Assigned vehicle" placeholder="Unassigned" options={vehicleOptions} value={v.assignedVehicleId} onChange={(x) => set('assignedVehicleId', x)} />
        {driver && <SelectField label="Status" required options={ref.options(LOOKUPS.driverStatus)} value={v.driverStatusCode} onChange={(x) => set('driverStatusCode', x)} />}
        <TextField label="Licence number" maxLength={30} className="input-uppercase" value={v.licenseNumber} onChange={(x) => set('licenseNumber', x)} />
        <DateField label="Licence expiry" value={v.licenseExpiry} onChange={(x) => set('licenseExpiry', x)} />
        <TextField label="UPI ID" maxLength={120} value={v.upiId} onChange={(x) => set('upiId', x)} />
      </div>
      <TextField label="Address" maxLength={300} value={v.address} onChange={(x) => set('address', x)} />
      <TextField label="Notes" maxLength={500} value={v.notes} onChange={(x) => set('notes', x)} />
      <label className="row field">
        <input type="checkbox" checked={v.hasBank} onChange={(e) => set('hasBank', e.target.checked)} />
        <span className="field-label">Bank account for wage transfers</span>
      </label>
      {v.hasBank && (
        <Fieldset legend="Bank account">
          <div className="form-grid">
            <TextField label="Account holder" required maxLength={120} value={v.accountHolder} onChange={(x) => set('accountHolder', x)} />
            <TextField label="Bank" required maxLength={120} value={v.bankName} onChange={(x) => set('bankName', x)} />
            <TextField label="Account number" required inputMode="numeric" pattern="[0-9]{9,18}" value={v.accountNumber} onChange={(x) => set('accountNumber', x)}
              hint={driver?.bankAccount ? `Current: ${driver.bankAccount.accountNumberMasked}. Re-enter to keep or change.` : undefined} />
            <TextField label="IFSC" required className="input-uppercase" pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}" value={v.ifsc} onChange={(x) => set('ifsc', x)} />
          </div>
        </Fieldset>
      )}
    </FormModal>
  );
}

export default function DriversPage() {
  usePageTitle('Drivers');
  const ref = useReference();
  const { can } = useAuth();
  const list = usePagedList((q, s) => api.drivers.list(q, s), { statusCode: '' });
  const [editing, setEditing] = useState<Driver | 'new' | null>(null);
  const [archiving, setArchiving] = useState<Driver | null>(null);
  const archive = useAction();

  const columns: Column<Driver>[] = [
    { header: 'Driver', cell: (d) => <><div className="strong">{d.fullName}</div>{d.upiId && <div className="muted small">UPI {d.upiId}</div>}</>, csv: (d) => d.fullName },
    { header: 'Mobile', cell: (d) => <ContactLink kind="phone" value={d.mobile} />, csv: (d) => d.mobile },
    { header: 'Daily wage', align: 'right', cell: (d) => (d.dailyWage != null ? ref.money(d.dailyWage) : '—'), csv: (d) => d.dailyWage ?? '' },
    { header: 'Vehicle', cell: (d) => d.assignedVehicleRegistration ?? <span className="muted">Unassigned</span>, csv: (d) => d.assignedVehicleRegistration ?? '' },
    { header: 'Licence', cell: (d) => d.licenseNumber ?? '—', csv: (d) => d.licenseNumber ?? '' },
    { header: 'Status', cell: (d) => <Badge>{ref.label(LOOKUPS.driverStatus, d.driverStatusCode)}</Badge>, csv: (d) => ref.label(LOOKUPS.driverStatus, d.driverStatusCode) },
    {
      header: 'Actions',
      cell: (d) => (
        <RequirePermission permission={PERMISSIONS.masterDataManage}>
          <span className="row">
            <Button variant="outline" size="sm" icon={<Pencil size={14} />} onClick={() => setEditing(d)}>Edit</Button>
            <Button variant="danger" size="sm" icon={<Archive size={14} />} onClick={() => setArchiving(d)}>Archive</Button>
          </span>
        </RequirePermission>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader title="Drivers" subtitle="Operators, wage rates, licences and payout details"
        actions={<>
          <ExportButton fileName="drivers" columns={columns} rows={list.data?.items} />
          {can(PERMISSIONS.masterDataManage) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setEditing('new')}>Add driver</Button>}
        </>} />
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name, mobile or licence" />
        <SelectField label="Status" placeholder="All statuses" options={ref.options(LOOKUPS.driverStatus)} value={list.filters.statusCode} onChange={(x) => list.setFilter('statusCode', x)} />
      </FilterBar>
      <DataTable columns={columns} rows={list.data?.items} rowKey={(d) => d.id} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No drivers match these filters." paging={pagingOf(list)} />

      {editing && <DriverFormModal driver={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
      <ConfirmDialog open={archiving !== null} title="Archive driver?" confirmLabel="Archive" pending={archive.pending}
        message="The driver is hidden from active lists. Trips, attendance and advances stay in history."
        onClose={() => setArchiving(null)}
        onConfirm={async () => {
          if (archiving && (await archive.run(() => api.drivers.archive(archiving.id), { success: 'Driver archived', failure: 'Could not archive driver' }))) {
            setArchiving(null);
            list.reload();
          }
        }} />
    </div>
  );
}
