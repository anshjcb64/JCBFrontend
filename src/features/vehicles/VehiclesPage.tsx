'use client';

import { useState } from 'react';
import { Archive, DollarSign, FilePlus, Pencil, PlusCircle, RefreshCw, Undo2, Wrench } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { StatusModal } from '@/components/forms/StatusModal';
import { RequirePermission } from '@/components/layout/RequirePermission';
import { Badge, Button, ConfirmDialog, ContactLink, DataTable, FilterBar, PageHeader, SearchInput, SelectField, TabBar, pagingOf, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useVehicleOptions } from '@/hooks/useEntityOptions';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { LOOKUPS, PERMISSIONS, SCHEMA_VALUES } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { MaintenanceEntry, RentalContract, Vehicle, VehicleDocument } from '@/types/api';
import { DocumentModal, MaintenanceModal, RentalContractModal, RentalPaymentModal, ReleaseRentalModal, VehicleFormModal } from './VehicleForms';

type Tab = 'fleet' | 'rentals' | 'documents' | 'maintenance';
type Dialog =
  | { kind: 'vehicle'; vehicle?: Vehicle }
  | { kind: 'status'; vehicle: Vehicle }
  | { kind: 'archive'; vehicle: Vehicle }
  | { kind: 'contract' }
  | { kind: 'pay' | 'release'; contract: RentalContract }
  | { kind: 'document' }
  | { kind: 'maintenance' }
  | null;

export default function VehiclesPage() {
  usePageTitle('Vehicles & Rentals');
  const ref = useReference();
  const { can } = useAuth();
  const [tab, setTab] = useState<Tab>('fleet');
  const [dialog, setDialog] = useState<Dialog>(null);
  const archive = useAction();

  const vehicles = usePagedList((q, s) => api.vehicles.list(q, s), { statusCode: '', vehicleTypeCode: '', ownershipTypeCode: '' });
  const rentals = usePagedList((q, s) => api.rentalContracts.list(q, s), { activeOnly: 'true' }, tab === 'rentals');
  const documents = usePagedList((q, s) => api.vehicleDocuments.list(q, s), { expiringWithinDays: String(ref.data!.settings.documentExpiryWarningDays) }, tab === 'documents');
  const maintenance = usePagedList((q, s) => api.maintenance.list(q, s), {}, tab === 'maintenance');
  const { vehicles: allVehicles, options: vehicleOptions } = useVehicleOptions();
  const rentedOptions = allVehicles.filter((v) => v.ownershipTypeCode === SCHEMA_VALUES.ownershipRented && !v.activeRental)
    .map((v) => ({ value: v.id, label: v.registrationNumber }));

  const closeAnd = (reload: () => void) => () => {
    setDialog(null);
    reload();
  };

  const vehicleColumns: Column<Vehicle>[] = [
    { header: 'Registration', cell: (v) => <><div className="strong">{v.registrationNumber}</div><div className="muted small">{v.model}</div></>, csv: (v) => v.registrationNumber },
    { header: 'Type', cell: (v) => ref.label(LOOKUPS.vehicleType, v.vehicleTypeCode), csv: (v) => ref.label(LOOKUPS.vehicleType, v.vehicleTypeCode) },
    { header: 'Ownership', cell: (v) => <Badge tone="info">{ref.label(LOOKUPS.ownershipType, v.ownershipTypeCode)}</Badge>, csv: (v) => ref.label(LOOKUPS.ownershipType, v.ownershipTypeCode) },
    { header: 'Status', cell: (v) => <Badge>{ref.label(LOOKUPS.vehicleStatus, v.vehicleStatusCode)}</Badge>, csv: (v) => ref.label(LOOKUPS.vehicleStatus, v.vehicleStatusCode) },
    { header: 'Odometer', align: 'right', cell: (v) => ref.number(v.currentOdometer), csv: (v) => v.currentOdometer },
    { header: 'Owner', cell: (v) => v.activeRental ? <><div>{v.activeRental.ownerName}</div><ContactLink kind="phone" value={v.activeRental.ownerPhone} /></> : <span className="muted">—</span>, csv: (v) => v.activeRental?.ownerName ?? '' },
    {
      header: 'Actions',
      cell: (v) => (
        <span className="row">
          <RequirePermission permission={PERMISSIONS.operationsWrite}>
            <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={() => setDialog({ kind: 'status', vehicle: v })}>Status</Button>
          </RequirePermission>
          <RequirePermission permission={PERMISSIONS.masterDataManage}>
            <Button variant="outline" size="sm" icon={<Pencil size={14} />} onClick={() => setDialog({ kind: 'vehicle', vehicle: v })}>Edit</Button>
            <Button variant="danger" size="sm" icon={<Archive size={14} />} onClick={() => setDialog({ kind: 'archive', vehicle: v })}>Archive</Button>
          </RequirePermission>
        </span>
      ),
    },
  ];

  const rentalColumns: Column<RentalContract>[] = [
    { header: 'Vehicle', cell: (r) => <span className="strong">{r.registrationNumber}</span>, csv: (r) => r.registrationNumber },
    { header: 'Owner', cell: (r) => <><div>{r.ownerName}</div><ContactLink kind="phone" value={r.ownerPhone} /></>, csv: (r) => r.ownerName },
    { header: 'Rent', cell: (r) => `${ref.money(r.rentRate)} · ${ref.label(LOOKUPS.rentBasis, r.rentBasisCode)}`, csv: (r) => r.rentRate },
    { header: 'Period', cell: (r) => `${ref.date(r.hiredOn)} → ${r.releasedOn ? ref.date(r.releasedOn) : 'active'}`, csv: (r) => `${r.hiredOn} - ${r.releasedOn ?? ''}` },
    { header: 'Accrued', align: 'right', cell: (r) => ref.money(r.accruedRent), csv: (r) => r.accruedRent },
    { header: 'Paid', align: 'right', cell: (r) => <span className="text-success">{ref.money(r.amountPaid)}</span>, csv: (r) => r.amountPaid },
    { header: 'Pending', align: 'right', cell: (r) => <span className={r.pendingAmount > 0 ? 'text-danger strong' : 'text-success'}>{ref.money(r.pendingAmount)}</span>, csv: (r) => r.pendingAmount },
    {
      header: 'Actions',
      cell: (r) => (
        <span className="row">
          <RequirePermission permission={PERMISSIONS.financePost}>
            <Button size="sm" icon={<DollarSign size={14} />} onClick={() => setDialog({ kind: 'pay', contract: r })}>Pay owner</Button>
          </RequirePermission>
          {!r.releasedOn && (
            <RequirePermission permission={PERMISSIONS.masterDataManage}>
              <Button variant="outline" size="sm" icon={<Undo2 size={14} />} onClick={() => setDialog({ kind: 'release', contract: r })}>Release</Button>
            </RequirePermission>
          )}
        </span>
      ),
    },
  ];

  const documentColumns: Column<VehicleDocument>[] = [
    { header: 'Vehicle', cell: (d) => <span className="strong">{d.registrationNumber}</span>, csv: (d) => d.registrationNumber },
    { header: 'Document', cell: (d) => ref.label(LOOKUPS.documentType, d.documentTypeCode), csv: (d) => ref.label(LOOKUPS.documentType, d.documentTypeCode) },
    { header: 'Number', cell: (d) => d.documentNumber, csv: (d) => d.documentNumber },
    { header: 'Expiry', cell: (d) => ref.date(d.expiryDate), csv: (d) => d.expiryDate ?? '' },
    { header: 'Status', cell: (d) => <Badge tone={d.isExpiringSoon ? 'danger' : 'success'}>{d.isExpiringSoon ? 'Expiring soon' : 'Valid'}</Badge>, csv: (d) => (d.isExpiringSoon ? 'Expiring soon' : 'Valid') },
  ];

  const maintenanceColumns: Column<MaintenanceEntry>[] = [
    { header: 'Date', cell: (m) => ref.date(m.serviceDate), csv: (m) => m.serviceDate },
    { header: 'Vehicle', cell: (m) => <span className="strong">{m.registrationNumber}</span>, csv: (m) => m.registrationNumber },
    { header: 'Work', cell: (m) => <><div>{m.maintenanceType}</div><div className="muted small">{m.description}</div></>, csv: (m) => m.maintenanceType },
    { header: 'Odometer', align: 'right', cell: (m) => (m.serviceOdometer != null ? ref.number(m.serviceOdometer) : '—'), csv: (m) => m.serviceOdometer ?? '' },
    { header: 'Next service', cell: (m) => ref.date(m.nextServiceDate), csv: (m) => m.nextServiceDate ?? '' },
    { header: 'Cost', align: 'right', cell: (m) => (m.cost != null ? <span className={m.costCancelled ? 'muted' : undefined}>{ref.money(m.cost)}{m.costCancelled ? ' (void)' : ''}</span> : '—'), csv: (m) => m.cost ?? '' },
  ];

  const tabs = [
    { key: 'fleet' as const, label: `Fleet (${vehicles.data?.totalCount ?? 0})` },
    { key: 'rentals' as const, label: 'Rental contracts' },
    { key: 'documents' as const, label: 'Documents' },
    { key: 'maintenance' as const, label: 'Maintenance' },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Vehicles & Rentals"
        subtitle="Own and rented machines, owner payouts, compliance documents and service history"
        actions={
          <>
            {tab === 'fleet' && <ExportButton fileName="vehicles" columns={vehicleColumns} rows={vehicles.data?.items} />}
            {tab === 'fleet' && can(PERMISSIONS.masterDataManage) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setDialog({ kind: 'vehicle' })}>Add vehicle</Button>}
            {tab === 'rentals' && can(PERMISSIONS.masterDataManage) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setDialog({ kind: 'contract' })}>New contract</Button>}
            {tab === 'documents' && can(PERMISSIONS.operationsWrite) && <Button size="sm" icon={<FilePlus size={16} />} onClick={() => setDialog({ kind: 'document' })}>Add document</Button>}
            {tab === 'maintenance' && can(PERMISSIONS.operationsWrite) && <Button size="sm" icon={<Wrench size={16} />} onClick={() => setDialog({ kind: 'maintenance' })}>Record service</Button>}
          </>
        }
      />
      <TabBar tabs={tabs} active={tab} onChange={setTab} />

      {tab === 'fleet' && (
        <>
          <FilterBar>
            <SearchInput value={vehicles.search} onChange={vehicles.setSearch} placeholder="Registration, model or owner" />
            <SelectField label="Type" placeholder="All types" options={ref.options(LOOKUPS.vehicleType)} value={vehicles.filters.vehicleTypeCode} onChange={(x) => vehicles.setFilter('vehicleTypeCode', x)} />
            <SelectField label="Ownership" placeholder="All" options={ref.options(LOOKUPS.ownershipType)} value={vehicles.filters.ownershipTypeCode} onChange={(x) => vehicles.setFilter('ownershipTypeCode', x)} />
            <SelectField label="Status" placeholder="All statuses" options={ref.options(LOOKUPS.vehicleStatus)} value={vehicles.filters.statusCode} onChange={(x) => vehicles.setFilter('statusCode', x)} />
          </FilterBar>
          <DataTable columns={vehicleColumns} rows={vehicles.data?.items} rowKey={(v) => v.id} loading={vehicles.loading} error={vehicles.error} onRetry={vehicles.reload}
            emptyMessage="No vehicles match these filters." paging={pagingOf(vehicles)} />
        </>
      )}

      {tab === 'rentals' && (
        <>
          <FilterBar>
            <SearchInput value={rentals.search} onChange={rentals.setSearch} placeholder="Owner or registration" />
            <SelectField label="Contracts" options={[{ value: 'true', label: 'Active only' }]} placeholder="All contracts" value={rentals.filters.activeOnly} onChange={(x) => rentals.setFilter('activeOnly', x)} />
          </FilterBar>
          <DataTable columns={rentalColumns} rows={rentals.data?.items} rowKey={(r) => r.id} loading={rentals.loading} error={rentals.error} onRetry={rentals.reload}
            emptyMessage="No rental contracts." paging={pagingOf(rentals)} />
        </>
      )}

      {tab === 'documents' && (
        <>
          <FilterBar>
            <SearchInput value={documents.search} onChange={documents.setSearch} placeholder="Document number or registration" />
            <SelectField label="Show" placeholder="All documents"
              options={[{ value: String(ref.data!.settings.documentExpiryWarningDays), label: `Expiring within ${ref.data!.settings.documentExpiryWarningDays} days` }]}
              value={documents.filters.expiringWithinDays} onChange={(x) => documents.setFilter('expiringWithinDays', x)} />
          </FilterBar>
          <DataTable columns={documentColumns} rows={documents.data?.items} rowKey={(d) => d.id} loading={documents.loading} error={documents.error} onRetry={documents.reload}
            emptyMessage="No documents in this view." paging={pagingOf(documents)} />
        </>
      )}

      {tab === 'maintenance' && (
        <>
          <FilterBar>
            <SearchInput value={maintenance.search} onChange={maintenance.setSearch} placeholder="Work done or registration" />
            <SelectField label="Vehicle" placeholder="All vehicles" options={vehicleOptions} value={maintenance.filters.vehicleId ?? ''} onChange={(x) => maintenance.setFilter('vehicleId', x)} />
          </FilterBar>
          <DataTable columns={maintenanceColumns} rows={maintenance.data?.items} rowKey={(m) => m.id} loading={maintenance.loading} error={maintenance.error} onRetry={maintenance.reload}
            emptyMessage="No maintenance recorded." paging={pagingOf(maintenance)} />
        </>
      )}

      {dialog?.kind === 'vehicle' && <VehicleFormModal vehicle={dialog.vehicle} onClose={() => setDialog(null)} onSaved={closeAnd(vehicles.reload)} />}
      {dialog?.kind === 'status' && (
        <StatusModal title={`Status: ${dialog.vehicle.registrationNumber}`} current={dialog.vehicle.vehicleStatusCode} options={ref.options(LOOKUPS.vehicleStatus)}
          onClose={() => setDialog(null)} save={(code) => api.vehicles.setStatus(dialog.vehicle.id, code)} onSaved={closeAnd(vehicles.reload)} />
      )}
      <ConfirmDialog open={dialog?.kind === 'archive'} title="Archive vehicle?" confirmLabel="Archive"
        message="The vehicle is hidden from active lists. Its trips, fuel and expenses stay in history." pending={archive.pending}
        onClose={() => setDialog(null)}
        onConfirm={async () => {
          if (dialog?.kind === 'archive' && (await archive.run(() => api.vehicles.archive(dialog.vehicle.id), { success: 'Vehicle archived', failure: 'Could not archive vehicle' }))) closeAnd(vehicles.reload)();
        }} />
      {dialog?.kind === 'contract' && <RentalContractModal vehicleOptions={rentedOptions} onClose={() => setDialog(null)} onSaved={closeAnd(rentals.reload)} />}
      {dialog?.kind === 'pay' && <RentalPaymentModal contract={dialog.contract} onClose={() => setDialog(null)} onSaved={closeAnd(rentals.reload)} />}
      {dialog?.kind === 'release' && <ReleaseRentalModal contract={dialog.contract} onClose={() => setDialog(null)} onSaved={closeAnd(rentals.reload)} />}
      {dialog?.kind === 'document' && <DocumentModal vehicleOptions={vehicleOptions} onClose={() => setDialog(null)} onSaved={closeAnd(documents.reload)} />}
      {dialog?.kind === 'maintenance' && <MaintenanceModal vehicleOptions={vehicleOptions} onClose={() => setDialog(null)} onSaved={closeAnd(maintenance.reload)} />}
    </div>
  );
}
