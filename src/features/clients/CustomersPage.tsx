'use client';

import { useState } from 'react';
import { Archive, Pencil, PlusCircle, Wallet } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { MoneyFields, emptyMoney, toMoneyInput } from '@/components/forms/MoneyFields';
import { moneyColumns, voidColumn } from '@/components/forms/columns';
import { useVoidDialog } from '@/components/forms/useVoidDialog';
import { RequirePermission } from '@/components/layout/RequirePermission';
import {
  Badge, Button, ConfirmDialog, ContactLink, DataTable, DateField, FilterBar, FormModal, NumberField, PageHeader, SearchInput, SelectField,
  StatCard, TabBar, TextField, pagingOf, type Column,
} from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useCustomerOptions, useSiteOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, toNumber, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { CUSTOMER_RECEIPT_TYPES, LOOKUPS, PERMISSIONS } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { Customer, CustomerReceipt } from '@/types/api';

function CustomerFormModal({ customer, onClose, onSaved }: { customer?: Customer; onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({
    contactName: customer?.contactName ?? '', companyName: customer?.companyName ?? '', mobile: customer?.mobile ?? '',
    billingAddress: customer?.billingAddress ?? '', gstin: customer?.gstin ?? '', paymentTermCode: customer?.paymentTermCode ?? '',
    openingBalance: customer ? String(customer.openingBalance) : '', notes: customer?.notes ?? '',
  });
  return (
    <FormModal open size="lg" title={customer ? `Edit ${customer.contactName}` : 'Add customer'} submitLabel={customer ? 'Save changes' : 'Add customer'}
      pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = {
          contactName: v.contactName.trim(), companyName: blankToUndefined(v.companyName), mobile: v.mobile.trim(),
          billingAddress: blankToUndefined(v.billingAddress), gstin: blankToUndefined(v.gstin.toUpperCase()),
          paymentTermCode: blankToUndefined(v.paymentTermCode), openingBalance: toNumber(v.openingBalance), notes: blankToUndefined(v.notes),
        };
        if (await run(() => (customer ? api.customers.update(customer.id, body) : api.customers.create(body)), { success: 'Customer saved', failure: 'Could not save customer' })) onSaved();
      }}>
      <div className="form-grid">
        <TextField label="Contact name" required maxLength={120} value={v.contactName} onChange={(x) => set('contactName', x)} />
        <TextField label="Company" maxLength={150} value={v.companyName} onChange={(x) => set('companyName', x)} />
        <TextField label="Mobile" type="tel" required maxLength={16} value={v.mobile} onChange={(x) => set('mobile', x)} />
        <TextField label="GSTIN" maxLength={15} className="input-uppercase" value={v.gstin} onChange={(x) => set('gstin', x)} />
        <SelectField label="Payment terms" placeholder="None" options={ref.options(LOOKUPS.paymentTerm)} value={v.paymentTermCode} onChange={(x) => set('paymentTermCode', x)} />
        <NumberField label="Opening balance" value={v.openingBalance} onChange={(x) => set('openingBalance', x)} />
      </div>
      <TextField label="Billing address" maxLength={300} value={v.billingAddress} onChange={(x) => set('billingAddress', x)} />
      <TextField label="Notes" maxLength={500} value={v.notes} onChange={(x) => set('notes', x)} />
    </FormModal>
  );
}

function ReceiptModal({ customer, onClose, onSaved }: { customer?: Customer; onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { options: customerOptions } = useCustomerOptions();
  const { sites } = useSiteOptions();
  const { run, pending } = useAction();
  const types = (ref.data?.transactionTypes ?? []).filter((t) => CUSTOMER_RECEIPT_TYPES.includes(t.code)).map((t) => ({ value: t.code, label: t.label }));
  const { values: v, set } = useForm({
    transactionTypeCode: '', customerId: customer?.id ?? '', siteId: '',
    money: emptyMoney(customer && customer.outstanding > 0 ? String(customer.outstanding) : ''),
  });
  const siteOptions = sites.filter((s) => s.customerId === v.customerId).map((s) => ({ value: s.id, label: s.siteName }));

  return (
    <FormModal open title="Record customer receipt" subtitle={customer ? `Outstanding ${ref.money(customer.outstanding)}` : undefined} submitLabel="Record receipt"
      pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = { ...toMoneyInput(v.money), transactionTypeCode: v.transactionTypeCode, customerId: v.customerId, siteId: blankToUndefined(v.siteId) };
        if (await run(() => api.customerReceipts.create(body), { success: 'Receipt recorded', failure: 'Could not record receipt' })) onSaved();
      }}>
      <div className="form-grid">
        <SelectField label="Receipt type" required placeholder="Choose…" options={types} value={v.transactionTypeCode} onChange={(x) => set('transactionTypeCode', x)} />
        <SelectField label="Customer" required placeholder="Choose…" options={customerOptions} value={v.customerId} disabled={Boolean(customer)}
          onChange={(x) => { set('customerId', x); set('siteId', ''); }} />
        <SelectField label="Site" placeholder="Whole account" options={siteOptions} value={v.siteId} onChange={(x) => set('siteId', x)} />
      </div>
      <MoneyFields value={v.money} onChange={(m) => set('money', m)} />
    </FormModal>
  );
}

type Tab = 'customers' | 'receipts';

export default function CustomersPage() {
  usePageTitle('Customers & Receipts');
  const ref = useReference();
  const { can } = useAuth();
  const [tab, setTab] = useState<Tab>('customers');
  const customers = usePagedList((q, s) => api.customers.list(q, s));
  const receipts = usePagedList((q, s) => api.customerReceipts.list(q, s), { transactionTypeCode: '', from: '', to: '' }, tab === 'receipts');
  const [editing, setEditing] = useState<Customer | 'new' | null>(null);
  const [receiptFor, setReceiptFor] = useState<Customer | 'any' | null>(null);
  const [archiving, setArchiving] = useState<Customer | null>(null);
  const archive = useAction();
  const { openVoid, voidDialog } = useVoidDialog({
    title: 'Void receipt?', message: 'The receipt and its ledger entry are cancelled and the customer balance is restored.',
    cancel: api.customerReceipts.cancel, onDone: () => { receipts.reload(); customers.reload(); },
  });
  const receiptTypes = (ref.data?.transactionTypes ?? []).filter((t) => CUSTOMER_RECEIPT_TYPES.includes(t.code)).map((t) => ({ value: t.code, label: t.label }));

  const customerColumns: Column<Customer>[] = [
    { header: 'Customer', cell: (c) => <><div className="strong">{c.contactName}</div><div className="muted small">{c.companyName}</div></>, csv: (c) => c.contactName },
    { header: 'Mobile', cell: (c) => <ContactLink kind="phone" value={c.mobile} />, csv: (c) => c.mobile },
    { header: 'Terms', cell: (c) => ref.label(LOOKUPS.paymentTerm, c.paymentTermCode), csv: (c) => ref.label(LOOKUPS.paymentTerm, c.paymentTermCode) },
    { header: 'Billed', align: 'right', cell: (c) => ref.money(c.totalBilling), csv: (c) => c.totalBilling },
    { header: 'Advances', align: 'right', cell: (c) => <span className="text-info">{ref.money(c.totalAdvance)}</span>, csv: (c) => c.totalAdvance },
    { header: 'Payments', align: 'right', cell: (c) => ref.money(c.totalPayment), csv: (c) => c.totalPayment },
    { header: 'Outstanding', align: 'right', cell: (c) => <span className={`strong ${c.outstanding > 0 ? 'text-warning' : 'text-success'}`}>{ref.money(c.outstanding)}</span>, csv: (c) => c.outstanding },
    {
      header: 'Actions',
      cell: (c) => (
        <span className="row">
          <RequirePermission permission={PERMISSIONS.operationsWrite}>
            <Button size="sm" icon={<Wallet size={14} />} onClick={() => setReceiptFor(c)}>Receipt</Button>
          </RequirePermission>
          <RequirePermission permission={PERMISSIONS.masterDataManage}>
            <Button variant="outline" size="sm" icon={<Pencil size={14} />} onClick={() => setEditing(c)}>Edit</Button>
            <Button variant="danger" size="sm" icon={<Archive size={14} />} onClick={() => setArchiving(c)}>Archive</Button>
          </RequirePermission>
        </span>
      ),
    },
  ];

  const receiptColumns: Column<CustomerReceipt>[] = [
    { header: 'Type', cell: (r) => <Badge tone="info">{ref.transactionTypeLabel(r.transactionTypeCode)}</Badge>, csv: (r) => ref.transactionTypeLabel(r.transactionTypeCode) },
    { header: 'Customer', cell: (r) => <span className="strong">{r.customerName}</span>, csv: (r) => r.customerName },
    { header: 'Site', cell: (r) => r.siteName ?? <span className="muted">Whole account</span>, csv: (r) => r.siteName ?? '' },
    ...moneyColumns<CustomerReceipt>((r) => r.money, ref),
    ...(can(PERMISSIONS.recordsVoid) ? [voidColumn<CustomerReceipt>((r) => r.money.isCancelled, (r) => r.id, openVoid)] : []),
  ];

  const totals = customers.data?.summary;
  return (
    <div className="page">
      <PageHeader title="Customers & Receipts" subtitle="Billing accounts, advances (held until billed) and payments"
        actions={<>
          {tab === 'customers'
            ? <ExportButton fileName="customers" columns={customerColumns} rows={customers.data?.items} />
            : <ExportButton fileName="customer_receipts" columns={receiptColumns} rows={receipts.data?.items} />}
          {can(PERMISSIONS.operationsWrite) && <Button variant="outline" size="sm" icon={<Wallet size={16} />} onClick={() => setReceiptFor('any')}>Record receipt</Button>}
          {can(PERMISSIONS.masterDataManage) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setEditing('new')}>Add customer</Button>}
        </>} />
      {totals && (
        <div className="stat-grid">
          <StatCard title="Billed work" value={ref.money(totals.billing)} tone="success" />
          <StatCard title="Advances held" value={ref.money(totals.advances)} tone="primary" />
          <StatCard title="Payments received" value={ref.money(totals.payments)} tone="primary" />
          <StatCard title="Outstanding" value={ref.money(totals.outstanding)} tone="warning" />
        </div>
      )}
      <TabBar tabs={[{ key: 'customers', label: 'Customers' }, { key: 'receipts', label: 'Receipts' }]} active={tab} onChange={setTab} />

      {tab === 'customers' ? (
        <>
          <FilterBar><SearchInput value={customers.search} onChange={customers.setSearch} placeholder="Name, company or mobile" /></FilterBar>
          <DataTable columns={customerColumns} rows={customers.data?.items} rowKey={(c) => c.id} loading={customers.loading} error={customers.error}
            onRetry={customers.reload} emptyMessage="No customers yet." paging={pagingOf(customers)} />
        </>
      ) : (
        <>
          <FilterBar>
            <SearchInput value={receipts.search} onChange={receipts.setSearch} placeholder="Customer or reference" />
            <SelectField label="Type" placeholder="All types" options={receiptTypes} value={receipts.filters.transactionTypeCode} onChange={(x) => receipts.setFilter('transactionTypeCode', x)} />
            <DateField label="From" value={receipts.filters.from} onChange={(x) => receipts.setFilter('from', x)} />
            <DateField label="To" value={receipts.filters.to} onChange={(x) => receipts.setFilter('to', x)} />
          </FilterBar>
          <DataTable columns={receiptColumns} rows={receipts.data?.items} rowKey={(r) => r.id} loading={receipts.loading} error={receipts.error}
            onRetry={receipts.reload} emptyMessage="No receipts in this view." paging={pagingOf(receipts)} />
        </>
      )}

      {editing && <CustomerFormModal customer={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); customers.reload(); }} />}
      {receiptFor && <ReceiptModal customer={receiptFor === 'any' ? undefined : receiptFor} onClose={() => setReceiptFor(null)}
        onSaved={() => { setReceiptFor(null); customers.reload(); receipts.reload(); }} />}
      <ConfirmDialog open={archiving !== null} title="Archive customer?" confirmLabel="Archive" pending={archive.pending}
        message="The customer is hidden from active lists. Sites, trips and receipts stay in history."
        onClose={() => setArchiving(null)}
        onConfirm={async () => {
          if (archiving && (await archive.run(() => api.customers.archive(archiving.id), { success: 'Customer archived', failure: 'Could not archive customer' }))) {
            setArchiving(null);
            customers.reload();
          }
        }} />
      {voidDialog}
    </div>
  );
}
