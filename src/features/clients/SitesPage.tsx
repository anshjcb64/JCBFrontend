'use client';

import { useState } from 'react';
import { History, Pencil, PlusCircle, RefreshCw } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { StatusModal } from '@/components/forms/StatusModal';
import { RequirePermission } from '@/components/layout/RequirePermission';
import {
  Badge, Button, DataTable, DateField, FilterBar, FormModal, Modal, NumberField, PageHeader, ProgressBar, SearchInput, SelectField, TextField,
  pagingOf, type Column,
} from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useCustomerOptions } from '@/hooks/useEntityOptions';
import { blankToUndefined, toNumber, toOptionalNumber, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import { LOOKUPS, PERMISSIONS } from '@/lib/contract';
import { addDays, today } from '@/lib/dates';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { Site, SiteRate } from '@/types/api';

function SiteFormModal({ site, onClose, onSaved }: { site?: Site; onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { options: customerOptions } = useCustomerOptions();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({
    customerId: site?.customerId ?? '', siteName: site?.siteName ?? '', location: site?.location ?? '', startDate: site?.startDate ?? '',
    expectedEndDate: site?.expectedEndDate ?? '', distanceKm: site?.distanceKm != null ? String(site.distanceKm) : '',
    contractTypeCode: site?.contractTypeCode ?? '', targetChakkar: site ? String(site.targetChakkar) : '', notes: site?.notes ?? '', initialRate: '',
  });
  return (
    <FormModal open size="lg" title={site ? `Edit ${site.siteName}` : 'Create site'} submitLabel={site ? 'Save changes' : 'Create site'} pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = {
          customerId: v.customerId, siteName: v.siteName.trim(), location: blankToUndefined(v.location), startDate: blankToUndefined(v.startDate),
          expectedEndDate: blankToUndefined(v.expectedEndDate), distanceKm: toOptionalNumber(v.distanceKm), contractTypeCode: blankToUndefined(v.contractTypeCode),
          targetChakkar: toNumber(v.targetChakkar), notes: blankToUndefined(v.notes),
        };
        const ok = await run(() => (site ? api.sites.update(site.id, body) : api.sites.create({ ...body, initialRatePerChakkar: toOptionalNumber(v.initialRate) })),
          { success: 'Site saved', failure: 'Could not save site' });
        if (ok) onSaved();
      }}>
      <div className="form-grid">
        <TextField label="Site name" required maxLength={150} value={v.siteName} onChange={(x) => set('siteName', x)} />
        <SelectField label="Customer" required placeholder="Choose…" options={customerOptions} value={v.customerId} onChange={(x) => set('customerId', x)} />
        <TextField label="Location" maxLength={200} value={v.location} onChange={(x) => set('location', x)} />
        <SelectField label="Contract type" placeholder="None" options={ref.options(LOOKUPS.contractType)} value={v.contractTypeCode} onChange={(x) => set('contractTypeCode', x)} />
        <NumberField label="Target chakkars" required value={v.targetChakkar} onChange={(x) => set('targetChakkar', x)} />
        <NumberField label="Distance (km)" value={v.distanceKm} onChange={(x) => set('distanceKm', x)} />
        <DateField label="Start date" value={v.startDate} onChange={(x) => set('startDate', x)} />
        <DateField label="Expected end" min={v.startDate || undefined} value={v.expectedEndDate} onChange={(x) => set('expectedEndDate', x)} />
        {!site && <NumberField label="Rate per chakkar" hint="Effective from the start date (or today)" value={v.initialRate} onChange={(x) => set('initialRate', x)} />}
      </div>
      <TextField label="Notes" maxLength={500} value={v.notes} onChange={(x) => set('notes', x)} />
    </FormModal>
  );
}

function RatesModal({ site, onClose, onChanged }: { site: Site; onClose: () => void; onChanged: () => void }) {
  const ref = useReference();
  const rates = useQuery((s) => api.sites.rates(site.id, s), `rates:${site.id}`);
  const { run, pending } = useAction();
  const open = rates.data?.find((r) => !r.effectiveTo);
  const earliest = open ? addDays(open.effectiveFrom, 1) : undefined;
  const [rate, setRate] = useState('');
  const [from, setFrom] = useState(today());

  const columns: Column<SiteRate>[] = [
    { header: 'Rate', cell: (r) => <span className="strong">{ref.money(r.ratePerChakkar)}</span> },
    { header: 'From', cell: (r) => ref.date(r.effectiveFrom) },
    { header: 'To', cell: (r) => (r.effectiveTo ? ref.date(r.effectiveTo) : <Badge tone="success">Current</Badge>) },
  ];

  return (
    <Modal open size="lg" title={`Rates: ${site.siteName}`} subtitle="Trips always bill at the rate in effect on their date" onClose={onClose}>
      <DataTable columns={columns} rows={rates.data} rowKey={(r) => r.id} loading={rates.loading} error={rates.error} onRetry={rates.reload} emptyMessage="No rates yet." />
      <RequirePermission permission={PERMISSIONS.masterDataManage}>
        <form className="form mt-md"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => api.sites.addRate(site.id, { ratePerChakkar: toNumber(rate), effectiveFrom: from }), { success: 'Rate added', failure: 'Could not add rate' })) {
              setRate('');
              rates.reload();
              onChanged();
            }
          }}>
          <div className="form-grid">
            <NumberField label="New rate per chakkar" required min={0.01} value={rate} onChange={setRate} />
            <DateField label="Effective from" required min={earliest} value={from} onChange={setFrom}
              hint={earliest ? `Must be on or after ${ref.date(earliest)}` : undefined} />
          </div>
          <Button type="submit" loading={pending} icon={<PlusCircle size={16} />}>Add rate</Button>
        </form>
      </RequirePermission>
    </Modal>
  );
}

type Dialog = { kind: 'form'; site?: Site } | { kind: 'status' | 'rates'; site: Site } | null;

export default function SitesPage() {
  usePageTitle('Sites & Rates');
  const ref = useReference();
  const { can } = useAuth();
  const { options: customerOptions } = useCustomerOptions();
  const list = usePagedList((q, s) => api.sites.list(q, s), { statusCode: '', customerId: '' });
  const [dialog, setDialog] = useState<Dialog>(null);
  const statusOptions = (ref.data?.siteStatuses ?? []).map((s) => ({ value: s.code, label: s.label }));
  const done = () => { setDialog(null); list.reload(); };

  const columns: Column<Site>[] = [
    { header: 'Site', cell: (s) => <><div className="strong">{s.siteName}</div><div className="muted small">{s.location}</div></>, csv: (s) => s.siteName },
    { header: 'Customer', cell: (s) => s.customerName, csv: (s) => s.customerName },
    { header: 'Rate', align: 'right', cell: (s) => (s.currentRate != null ? ref.money(s.currentRate) : <span className="text-warning">No rate</span>), csv: (s) => s.currentRate ?? '' },
    { header: 'Progress', cell: (s) => <ProgressBar percent={s.progressPercent} label={`${s.completedChakkar} / ${s.targetChakkar}`} />, csv: (s) => `${s.completedChakkar}/${s.targetChakkar}` },
    { header: 'Revenue', align: 'right', cell: (s) => <span className="text-success strong">{ref.money(s.totalRevenue)}</span>, csv: (s) => s.totalRevenue },
    { header: 'Status', cell: (s) => <Badge>{ref.siteStatusLabel(s.siteStatusCode)}</Badge>, csv: (s) => ref.siteStatusLabel(s.siteStatusCode) },
    {
      header: 'Actions',
      cell: (s) => (
        <span className="row">
          <Button variant="outline" size="sm" icon={<History size={14} />} onClick={() => setDialog({ kind: 'rates', site: s })}>Rates</Button>
          <RequirePermission permission={PERMISSIONS.operationsWrite}>
            <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={() => setDialog({ kind: 'status', site: s })}>Status</Button>
          </RequirePermission>
          <RequirePermission permission={PERMISSIONS.masterDataManage}>
            <Button variant="outline" size="sm" icon={<Pencil size={14} />} onClick={() => setDialog({ kind: 'form', site: s })}>Edit</Button>
          </RequirePermission>
        </span>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader title="Sites & Rates" subtitle="Project sites, targets, progress and rate history"
        actions={<>
          <ExportButton fileName="sites" columns={columns} rows={list.data?.items} />
          {can(PERMISSIONS.masterDataManage) && <Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setDialog({ kind: 'form' })}>Create site</Button>}
        </>} />
      <FilterBar>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Site, location or customer" />
        <SelectField label="Customer" placeholder="All customers" options={customerOptions} value={list.filters.customerId} onChange={(x) => list.setFilter('customerId', x)} />
        <SelectField label="Status" placeholder="All statuses" options={statusOptions} value={list.filters.statusCode} onChange={(x) => list.setFilter('statusCode', x)} />
      </FilterBar>
      <DataTable columns={columns} rows={list.data?.items} rowKey={(s) => s.id} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No sites match these filters." paging={pagingOf(list)} />

      {dialog?.kind === 'form' && <SiteFormModal site={dialog.site} onClose={() => setDialog(null)} onSaved={done} />}
      {dialog?.kind === 'status' && <StatusModal title={`Status: ${dialog.site.siteName}`} current={dialog.site.siteStatusCode} options={statusOptions}
        onClose={() => setDialog(null)} save={(code) => api.sites.setStatus(dialog.site.id, code)} onSaved={done} />}
      {dialog?.kind === 'rates' && <RatesModal site={dialog.site} onClose={() => setDialog(null)} onChanged={list.reload} />}
    </div>
  );
}
