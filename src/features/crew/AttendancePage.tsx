'use client';

import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { Badge, Button, DataTable, DateField, FilterBar, FormModal, NumberField, PageHeader, SelectField, StatCard, TextField, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useDriverOptions, useVehicleOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import { LOOKUPS, PERMISSIONS } from '@/lib/contract';
import { today } from '@/lib/dates';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { Attendance } from '@/types/api';

function MarkAttendanceModal({ date, onClose, onSaved }: { date: string; onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { drivers, options: driverOptions } = useDriverOptions();
  const { options: vehicleOptions } = useVehicleOptions();
  const deductionTypes = ref.options(LOOKUPS.deductionType);
  const { run, pending } = useAction();
  const { values: v, set } = useForm({
    driverId: '', isPresent: true, vehicleId: '', shiftCode: '', remarks: '',
    deductions: Object.fromEntries(deductionTypes.map((d) => [d.value, ''])) as Record<string, string>,
  });

  const pickDriver = (driverId: string) => {
    set('driverId', driverId);
    const assigned = drivers.find((d) => d.id === driverId)?.assignedVehicleId;
    if (assigned) set('vehicleId', assigned);
  };

  return (
    <FormModal open title="Mark attendance" subtitle={ref.date(date)} submitLabel="Save attendance" pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = {
          driverId: v.driverId, workDate: date, isPresent: v.isPresent, vehicleId: blankToUndefined(v.vehicleId), shiftCode: v.shiftCode,
          remarks: blankToUndefined(v.remarks),
          deductions: Object.entries(v.deductions).filter(([, amount]) => Number(amount) > 0).map(([code, amount]) => ({ deductionTypeCode: code, amount: Number(amount) })),
        };
        if (await run(() => api.attendance.create(body), { success: 'Attendance saved', failure: 'Could not save attendance' })) onSaved();
      }}>
      <SelectField label="Driver" required placeholder="Choose…" options={driverOptions} value={v.driverId} onChange={pickDriver} />
      <div className="field">
        <span className="field-label">Presence</span>
        <div className="toggle-group">
          <Button variant={v.isPresent ? 'success' : 'outline'} onClick={() => set('isPresent', true)}>Present</Button>
          <Button variant={!v.isPresent ? 'danger' : 'outline'} onClick={() => set('isPresent', false)}>Absent</Button>
        </div>
      </div>
      <div className="form-grid">
        <SelectField label="Shift" required placeholder="Choose…" options={ref.options(LOOKUPS.shift)} value={v.shiftCode} onChange={(x) => set('shiftCode', x)} />
        <SelectField label="Vehicle" placeholder="None" options={vehicleOptions} value={v.vehicleId} onChange={(x) => set('vehicleId', x)} />
        {deductionTypes.map((d) => (
          <NumberField key={d.value} label={`${d.label}`} value={v.deductions[d.value] ?? ''} onChange={(x) => set('deductions', { ...v.deductions, [d.value]: x })} />
        ))}
      </div>
      <TextField label="Remarks" maxLength={500} value={v.remarks} onChange={(x) => set('remarks', x)} />
      <p className="muted small">The daily wage comes from the driver&apos;s wage history. Chakkars are counted from logged trips.</p>
    </FormModal>
  );
}

export default function AttendancePage() {
  usePageTitle('Attendance & Wages');
  const ref = useReference();
  const { can } = useAuth();
  const [date, setDate] = useState(today());
  const [marking, setMarking] = useState(false);
  const day = useQuery((s) => api.attendance.byDate(date, s), `attendance:${date}`);

  const columns: Column<Attendance>[] = [
    { header: 'Driver', cell: (a) => <span className="strong">{a.driverName}</span>, csv: (a) => a.driverName },
    { header: 'Status', cell: (a) => <Badge tone={a.isPresent ? 'success' : 'danger'}>{a.isPresent ? 'Present' : 'Absent'}</Badge>, csv: (a) => (a.isPresent ? 'Present' : 'Absent') },
    { header: 'Shift', cell: (a) => ref.label(LOOKUPS.shift, a.shiftCode), csv: (a) => ref.label(LOOKUPS.shift, a.shiftCode) },
    { header: 'Vehicle', cell: (a) => a.vehicleRegistration ?? '—', csv: (a) => a.vehicleRegistration ?? '' },
    { header: 'Chakkars', align: 'right', cell: (a) => a.chakkarCount, csv: (a) => a.chakkarCount },
    { header: 'Wage', align: 'right', cell: (a) => ref.money(a.dailyWage), csv: (a) => a.dailyWage },
    { header: 'Deductions', align: 'right', cell: (a) => <span className="text-danger" title={a.deductions.map((d) => `${ref.label(LOOKUPS.deductionType, d.deductionTypeCode)}: ${d.amount}`).join(', ')}>{ref.money(a.totalDeductions)}</span>, csv: (a) => a.totalDeductions },
    { header: 'Net payable', align: 'right', cell: (a) => <span className="strong text-success">{ref.money(a.netPayable)}</span>, csv: (a) => a.netPayable },
    { header: 'Remarks', cell: (a) => <span className="muted">{a.remarks ?? '—'}</span>, csv: (a) => a.remarks ?? '' },
  ];

  const s = day.data?.summary;
  return (
    <div className="page">
      <PageHeader title="Attendance & Wages" subtitle="Daily presence, deductions and net wages"
        actions={<>
          <ExportButton fileName={`attendance_${date}`} columns={columns} rows={day.data?.items} />
          {can(PERMISSIONS.operationsWrite) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setMarking(true)}>Mark attendance</Button>}
        </>} />
      <FilterBar>
        <DateField label="Date" value={date} max={today()} onChange={setDate} />
      </FilterBar>
      {s && (
        <div className="stat-grid">
          <StatCard title="Present" value={s.present} tone="success" />
          <StatCard title="Absent" value={s.absent} tone="danger" />
          <StatCard title="Chakkars" value={ref.number(s.chakkars)} />
          <StatCard title="Net wages" value={ref.money(s.netPayable)} tone="warning" />
        </div>
      )}
      <DataTable columns={columns} rows={day.data?.items} rowKey={(a) => a.id} loading={day.loading} error={day.error} onRetry={day.reload}
        emptyMessage={`No attendance recorded for ${ref.date(date)}.`} />
      {marking && <MarkAttendanceModal date={date} onClose={() => setMarking(false)} onSaved={() => { setMarking(false); day.reload(); }} />}
    </div>
  );
}
