'use client';

import { useState, type FormEvent } from 'react';
import { PlusCircle, Power, Save } from 'lucide-react';
import { Badge, Button, DataTable, NumberField, PageHeader, SelectField, TextField, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { SCHEMA_VALUES } from '@/lib/contract';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { AppSettings, ExpenseCategory } from '@/types/api';

const optional = (v?: string | null) => v ?? '';

export default function SettingsPage() {
  usePageTitle('Settings');
  const ref = useReference();
  const settings = ref.data!.settings;
  const save = useAction();
  const category = useAction();
  const { values: v, set } = useForm({
    companyName: settings.companyName, tagline: optional(settings.tagline), supportPhone: optional(settings.supportPhone),
    supportEmail: optional(settings.supportEmail), dispatchPhone: optional(settings.dispatchPhone), operationsEmail: optional(settings.operationsEmail),
    currencyCode: settings.currencyCode, locale: settings.locale, documentExpiryWarningDays: String(settings.documentExpiryWarningDays),
    defaultReportRangeDays: String(settings.defaultReportRangeDays), otpExpiryMinutes: String(settings.otpExpiryMinutes), otpLength: String(settings.otpLength),
  });
  const [newCategory, setNewCategory] = useState({ group: '', name: '' });
  const groups = [
    { value: SCHEMA_VALUES.expenseGroupVehicle, label: 'Vehicle' },
    { value: SCHEMA_VALUES.expenseGroupGeneral, label: 'General' },
  ];

  const submitSettings = async (e: FormEvent) => {
    e.preventDefault();
    const empty = (s: string) => (s.trim() === '' ? null : s.trim());
    const body: AppSettings = {
      companyName: v.companyName.trim(), tagline: empty(v.tagline), supportPhone: empty(v.supportPhone), supportEmail: empty(v.supportEmail),
      dispatchPhone: empty(v.dispatchPhone), operationsEmail: empty(v.operationsEmail), currencyCode: v.currencyCode.trim().toUpperCase(), locale: v.locale.trim(),
      documentExpiryWarningDays: Number(v.documentExpiryWarningDays), defaultReportRangeDays: Number(v.defaultReportRangeDays),
      otpExpiryMinutes: Number(v.otpExpiryMinutes), otpLength: Number(v.otpLength),
    };
    if (await save.run(() => api.settings.update(body), { success: 'Settings saved', failure: 'Could not save settings' })) await ref.reload();
  };

  const columns: Column<ExpenseCategory>[] = [
    { header: 'Group', cell: (c) => groups.find((g) => g.value === c.group)?.label ?? c.group },
    { header: 'Name', cell: (c) => <span className="strong">{c.name}</span> },
    { header: 'Status', cell: (c) => <Badge tone={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      header: 'Actions',
      cell: (c) => (
        <Button variant="outline" size="sm" icon={<Power size={14} />}
          onClick={async () => {
            if (await category.run(() => api.settings.toggleCategory(c.id), { success: 'Category updated', failure: 'Could not update category' })) await ref.reload();
          }}>
          {c.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader title="Settings" subtitle="Organisation details, display format and business thresholds (stored in the database)" />
      <form className="panel panel-padded form" onSubmit={submitSettings}>
        <div className="panel-title">Organisation</div>
        <div className="form-grid">
          <TextField label="Company name" required maxLength={120} value={v.companyName} onChange={(x) => set('companyName', x)} />
          <TextField label="Tagline" maxLength={200} value={v.tagline} onChange={(x) => set('tagline', x)} />
          <TextField label="Support phone" type="tel" maxLength={16} value={v.supportPhone} onChange={(x) => set('supportPhone', x)} />
          <TextField label="Support email" type="email" value={v.supportEmail} onChange={(x) => set('supportEmail', x)} />
          <TextField label="Dispatch phone" type="tel" maxLength={16} value={v.dispatchPhone} onChange={(x) => set('dispatchPhone', x)} />
          <TextField label="Operations email" type="email" value={v.operationsEmail} onChange={(x) => set('operationsEmail', x)} />
        </div>
        <div className="panel-title">Format & rules</div>
        <div className="form-grid">
          <TextField label="Currency (ISO code)" required pattern="[A-Za-z]{3}" maxLength={3} className="input-uppercase" value={v.currencyCode} onChange={(x) => set('currencyCode', x)} />
          <TextField label="Locale" required maxLength={10} hint="e.g. en-IN" value={v.locale} onChange={(x) => set('locale', x)} />
          <NumberField label="Document expiry warning (days)" required min={1} max={365} value={v.documentExpiryWarningDays} onChange={(x) => set('documentExpiryWarningDays', x)} />
          <NumberField label="Default report range (days)" required min={1} max={3650} value={v.defaultReportRangeDays} onChange={(x) => set('defaultReportRangeDays', x)} />
          <NumberField label="Code expiry (minutes)" required min={1} max={60} value={v.otpExpiryMinutes} onChange={(x) => set('otpExpiryMinutes', x)} />
          <NumberField label="Code length (digits)" required min={4} max={10} value={v.otpLength} onChange={(x) => set('otpLength', x)} />
        </div>
        <div><Button type="submit" loading={save.pending} icon={<Save size={16} />}>Save settings</Button></div>
      </form>

      <div className="panel-title">Expense categories</div>
      <form className="panel filter-bar"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await category.run(() => api.settings.createCategory(newCategory.group, newCategory.name.trim()), { success: 'Category added', failure: 'Could not add category' })) {
            setNewCategory({ group: '', name: '' });
            await ref.reload();
          }
        }}>
        <SelectField label="Group" required placeholder="Choose…" options={groups} value={newCategory.group} onChange={(group) => setNewCategory((c) => ({ ...c, group }))} />
        <TextField label="Name" required maxLength={80} fieldClassName="field-grow" value={newCategory.name} onChange={(name) => setNewCategory((c) => ({ ...c, name }))} />
        <Button type="submit" loading={category.pending} icon={<PlusCircle size={16} />}>Add category</Button>
      </form>
      <DataTable columns={columns} rows={ref.data?.expenseCategories} rowKey={(c) => String(c.id)} emptyMessage="No categories." />
    </div>
  );
}
