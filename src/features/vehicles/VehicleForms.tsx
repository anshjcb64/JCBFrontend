'use client';
import { useState } from 'react';

import { DateField, FormModal, NumberField, SelectField, TextField, Fieldset } from '@/components/ui';
import { MoneyFields, emptyMoney, toMoneyInput, type MoneyFormValues } from '@/components/forms/MoneyFields';
import { useAction } from '@/hooks/useAction';
import { useExpenseCategoryOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, toNumber, toOptionalNumber, useForm } from '@/hooks/useForm';
import { api } from '@/lib/api';
import { LOOKUPS, SCHEMA_VALUES } from '@/lib/contract';
import { today } from '@/lib/dates';
import { useReference, type SelectOption } from '@/providers/ReferenceDataProvider';
import type { RentalContract, RentalTermsInput, Vehicle } from '@/types/api';

interface ModalProps {
  onClose: () => void;
  onSaved: () => void;
}

// ---------- Rental terms (shared by "new rented vehicle" and "new contract") ----------
interface RentalForm { ownerName: string; ownerPhone: string; rentBasisCode: string; rentRate: string; hiredOn: string; notes: string }
const emptyRental = (): RentalForm => ({ ownerName: '', ownerPhone: '', rentBasisCode: '', rentRate: '', hiredOn: today(), notes: '' });
const toRentalInput = (r: RentalForm): RentalTermsInput => ({
  ownerName: r.ownerName.trim(), ownerPhone: blankToUndefined(r.ownerPhone), rentBasisCode: r.rentBasisCode,
  rentRate: toNumber(r.rentRate), hiredOn: r.hiredOn, notes: blankToUndefined(r.notes),
});

function RentalFields({ value, onChange }: { value: RentalForm; onChange: (v: RentalForm) => void }) {
  const ref = useReference();
  const set = <K extends keyof RentalForm>(k: K, v: RentalForm[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="form-grid">
      <TextField label="Owner name" required maxLength={120} value={value.ownerName} onChange={(v) => set('ownerName', v)} />
      <TextField label="Owner phone" type="tel" maxLength={16} value={value.ownerPhone} onChange={(v) => set('ownerPhone', v)} />
      <SelectField label="Rent basis" required placeholder="Choose…" options={ref.options(LOOKUPS.rentBasis)} value={value.rentBasisCode} onChange={(v) => set('rentBasisCode', v)} />
      <NumberField label="Rent rate" required min={0.01} value={value.rentRate} onChange={(v) => set('rentRate', v)} />
      <DateField label="Hired on" required value={value.hiredOn} onChange={(v) => set('hiredOn', v)} />
      <TextField label="Contract notes" maxLength={500} value={value.notes} onChange={(v) => set('notes', v)} />
    </div>
  );
}

// ---------- Vehicle create / edit ----------
export function VehicleFormModal({ vehicle, onClose, onSaved }: ModalProps & { vehicle?: Vehicle }) {
  const ref = useReference();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({
    registrationNumber: vehicle?.registrationNumber ?? '',
    vehicleTypeCode: vehicle?.vehicleTypeCode ?? '',
    ownershipTypeCode: vehicle?.ownershipTypeCode ?? '',
    model: vehicle?.model ?? '',
    purchaseDate: vehicle?.purchaseDate ?? '',
    openingOdometer: vehicle ? String(vehicle.openingOdometer) : '',
    notes: vehicle?.notes ?? '',
    rental: emptyRental(),
  });
  const isNewRental = !vehicle && v.ownershipTypeCode === SCHEMA_VALUES.ownershipRented;

  const submit = async () => {
    const body = {
      registrationNumber: v.registrationNumber.trim().toUpperCase(),
      vehicleTypeCode: v.vehicleTypeCode,
      ownershipTypeCode: v.ownershipTypeCode,
      model: blankToUndefined(v.model),
      purchaseDate: blankToUndefined(v.purchaseDate),
      openingOdometer: toNumber(v.openingOdometer),
      notes: blankToUndefined(v.notes),
    };
    const ok = await run(
      () => (vehicle ? api.vehicles.update(vehicle.id, body) : api.vehicles.create({ ...body, rental: isNewRental ? toRentalInput(v.rental) : undefined })),
      { success: vehicle ? 'Vehicle updated' : 'Vehicle added', successDetail: body.registrationNumber, failure: 'Could not save vehicle' }
    );
    if (ok) onSaved();
  };

  return (
    <FormModal open size="lg" title={vehicle ? `Edit ${vehicle.registrationNumber}` : 'Add vehicle'} submitLabel={vehicle ? 'Save changes' : 'Add vehicle'}
      pending={pending} onClose={onClose} onSubmit={submit}>
      <div className="form-grid">
        <TextField label="Registration number" required maxLength={20} className="input-uppercase" value={v.registrationNumber} onChange={(x) => set('registrationNumber', x)} />
        <SelectField label="Vehicle type" required placeholder="Choose…" options={ref.options(LOOKUPS.vehicleType)} value={v.vehicleTypeCode} onChange={(x) => set('vehicleTypeCode', x)} />
        <SelectField label="Ownership" required placeholder="Choose…" options={ref.options(LOOKUPS.ownershipType)} value={v.ownershipTypeCode} onChange={(x) => set('ownershipTypeCode', x)}
          disabled={Boolean(vehicle?.activeRental)} hint={vehicle?.activeRental ? 'Release the active rental before changing ownership.' : undefined} />
        <TextField label="Make / model" maxLength={120} value={v.model} onChange={(x) => set('model', x)} />
        <DateField label="Purchase date" value={v.purchaseDate} onChange={(x) => set('purchaseDate', x)} />
        <NumberField label="Opening odometer" value={v.openingOdometer} onChange={(x) => set('openingOdometer', x)} />
      </div>
      <TextField label="Notes" maxLength={500} value={v.notes} onChange={(x) => set('notes', x)} />
      {isNewRental && (
        <Fieldset legend="Rental terms">
          <RentalFields value={v.rental} onChange={(r) => set('rental', r)} />
        </Fieldset>
      )}
    </FormModal>
  );
}

// ---------- New contract for an existing rented vehicle ----------
export function RentalContractModal({ vehicleOptions, onClose, onSaved }: ModalProps & { vehicleOptions: SelectOption[] }) {
  const { run, pending } = useAction();
  const { values, set } = useForm({ vehicleId: '', rental: emptyRental() });
  return (
    <FormModal open size="lg" title="New rental contract" submitLabel="Create contract" pending={pending} onClose={onClose}
      onSubmit={async () => {
        if (await run(() => api.rentalContracts.create({ vehicleId: values.vehicleId, ...toRentalInput(values.rental) }), { success: 'Contract created', failure: 'Could not create contract' })) onSaved();
      }}>
      <SelectField label="Rented vehicle" required placeholder="Choose…" options={vehicleOptions} value={values.vehicleId} onChange={(x) => set('vehicleId', x)} />
      <RentalFields value={values.rental} onChange={(r) => set('rental', r)} />
    </FormModal>
  );
}

export function RentalPaymentModal({ contract, onClose, onSaved }: ModalProps & { contract: RentalContract }) {
  const ref = useReference();
  const { run, pending } = useAction();
  const { values, setValues } = useForm<MoneyFormValues>(emptyMoney(contract.pendingAmount > 0 ? String(contract.pendingAmount) : ''));
  return (
    <FormModal open title={`Pay ${contract.ownerName}`} subtitle={`Pending ${ref.money(contract.pendingAmount)}`} submitLabel="Record payment"
      pending={pending} onClose={onClose}
      onSubmit={async () => {
        if (await run(() => api.rentalContracts.pay(contract.id, toMoneyInput(values)), { success: 'Payment recorded', failure: 'Could not record payment' })) onSaved();
      }}>
      <MoneyFields value={values} onChange={setValues} />
    </FormModal>
  );
}

export function ReleaseRentalModal({ contract, onClose, onSaved }: ModalProps & { contract: RentalContract }) {
  const ref = useReference();
  const { run, pending } = useAction();
  const [releasedOn, setReleasedOn] = useState(today());
  return (
    <FormModal open size="sm" title={`Release ${contract.registrationNumber}`} subtitle={`Hired ${ref.date(contract.hiredOn)}`} submitLabel="Release vehicle"
      pending={pending} onClose={onClose}
      onSubmit={async () => {
        if (await run(() => api.rentalContracts.release(contract.id, releasedOn), { success: 'Vehicle released', failure: 'Could not release vehicle' })) onSaved();
      }}>
      <DateField label="Release date" required min={contract.hiredOn} value={releasedOn} onChange={setReleasedOn} />
    </FormModal>
  );
}

// ---------- Documents ----------
export function DocumentModal({ vehicleOptions, onClose, onSaved }: ModalProps & { vehicleOptions: SelectOption[] }) {
  const ref = useReference();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({ vehicleId: '', documentTypeCode: '', documentNumber: '', issueDate: '', expiryDate: '', notes: '' });
  return (
    <FormModal open title="Add compliance document" submitLabel="Save document" pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = { ...v, issueDate: blankToUndefined(v.issueDate), expiryDate: blankToUndefined(v.expiryDate), notes: blankToUndefined(v.notes) };
        if (await run(() => api.vehicleDocuments.create(body), { success: 'Document saved', failure: 'Could not save document' })) onSaved();
      }}>
      <div className="form-grid">
        <SelectField label="Vehicle" required placeholder="Choose…" options={vehicleOptions} value={v.vehicleId} onChange={(x) => set('vehicleId', x)} />
        <SelectField label="Document type" required placeholder="Choose…" options={ref.options(LOOKUPS.documentType)} value={v.documentTypeCode} onChange={(x) => set('documentTypeCode', x)} />
        <TextField label="Document / policy number" required maxLength={100} value={v.documentNumber} onChange={(x) => set('documentNumber', x)} />
        <DateField label="Issue date" value={v.issueDate} onChange={(x) => set('issueDate', x)} />
        <DateField label="Expiry date" value={v.expiryDate} min={v.issueDate || undefined} onChange={(x) => set('expiryDate', x)} />
      </div>
      <TextField label="Notes" maxLength={500} value={v.notes} onChange={(x) => set('notes', x)} />
    </FormModal>
  );
}

// ---------- Maintenance ----------
export function MaintenanceModal({ vehicleOptions, onClose, onSaved }: ModalProps & { vehicleOptions: SelectOption[] }) {
  const { run, pending } = useAction();
  const categories = useExpenseCategoryOptions(SCHEMA_VALUES.expenseGroupVehicle);
  const { values: v, set } = useForm({
    vehicleId: '', maintenanceType: '', serviceDate: today(), serviceOdometer: '', nextServiceDate: '', nextServiceOdometer: '', description: '',
    hasCost: false, cost: emptyMoney(), expenseCategoryId: '', vendor: '',
  });

  return (
    <FormModal open size="lg" title="Record maintenance" submitLabel="Save record" pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = {
          vehicleId: v.vehicleId, maintenanceType: v.maintenanceType.trim(), serviceDate: v.serviceDate,
          serviceOdometer: toOptionalNumber(v.serviceOdometer), nextServiceDate: blankToUndefined(v.nextServiceDate),
          nextServiceOdometer: toOptionalNumber(v.nextServiceOdometer), description: blankToUndefined(v.description),
          cost: v.hasCost ? { ...toMoneyInput(v.cost), expenseCategoryId: Number(v.expenseCategoryId), vendor: blankToUndefined(v.vendor) } : undefined,
        };
        if (await run(() => api.maintenance.create(body), { success: 'Maintenance recorded', failure: 'Could not save maintenance' })) onSaved();
      }}>
      <div className="form-grid">
        <SelectField label="Vehicle" required placeholder="Choose…" options={vehicleOptions} value={v.vehicleId} onChange={(x) => set('vehicleId', x)} />
        <TextField label="Work done" required maxLength={60} value={v.maintenanceType} onChange={(x) => set('maintenanceType', x)} />
        <DateField label="Service date" required value={v.serviceDate} onChange={(x) => set('serviceDate', x)} />
        <NumberField label="Odometer at service" value={v.serviceOdometer} onChange={(x) => set('serviceOdometer', x)} />
        <DateField label="Next service date" min={v.serviceDate} value={v.nextServiceDate} onChange={(x) => set('nextServiceDate', x)} />
        <NumberField label="Next service odometer" value={v.nextServiceOdometer} onChange={(x) => set('nextServiceOdometer', x)} />
      </div>
      <TextField label="Description" maxLength={500} value={v.description} onChange={(x) => set('description', x)} />
      <label className="row field">
        <input type="checkbox" checked={v.hasCost} onChange={(e) => set('hasCost', e.target.checked)} />
        <span className="field-label">This service was paid (records a vehicle expense)</span>
      </label>
      {v.hasCost && (
        <Fieldset legend="Payment">
          <div className="form-grid">
            <SelectField label="Expense category" required placeholder="Choose…" options={categories} value={v.expenseCategoryId} onChange={(x) => set('expenseCategoryId', x)} />
            <TextField label="Workshop / vendor" maxLength={150} value={v.vendor} onChange={(x) => set('vendor', x)} />
          </div>
          <MoneyFields value={v.cost} onChange={(c) => set('cost', c)} />
        </Fieldset>
      )}
    </FormModal>
  );
}
