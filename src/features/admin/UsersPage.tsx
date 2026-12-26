'use client';

import { useState } from 'react';
import { PlusCircle, Power } from 'lucide-react';
import { Badge, Button, ContactLink, DataTable, FilterBar, FormModal, PageHeader, SearchInput, SelectField, TextField, pagingOf, type Column } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { blankToUndefined, useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePagedList } from '@/hooks/usePagedList';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { ManagedUser } from '@/types/api';

function CreateUserModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const ref = useReference();
  const { run, pending } = useAction();
  const { values: v, set } = useForm({ fullName: '', email: '', phone: '', password: '', roleCode: '' });
  const roles = (ref.data?.roles ?? []).map((r) => ({ value: r.code, label: r.label }));
  const description = ref.data?.roles.find((r) => r.code === v.roleCode)?.description;
  const minLength = ref.data!.passwordMinLength;

  return (
    <FormModal open title="Add staff user" submitLabel="Create account" pending={pending} onClose={onClose}
      onSubmit={async () => {
        const body = { fullName: v.fullName.trim(), email: v.email.trim(), phone: blankToUndefined(v.phone), password: v.password, roleCode: v.roleCode };
        if (await run(() => api.users.create(body), { success: 'User created', successDetail: body.email, failure: 'Could not create user' })) onSaved();
      }}>
      <TextField label="Full name" required maxLength={120} value={v.fullName} onChange={(x) => set('fullName', x)} />
      <div className="form-grid">
        <TextField label="Email" type="email" required maxLength={254} value={v.email} onChange={(x) => set('email', x)} />
        <TextField label="Phone" type="tel" maxLength={16} value={v.phone} onChange={(x) => set('phone', x)} />
        <TextField label="Initial password" type="password" autoComplete="new-password" required minLength={minLength}
          hint={`At least ${minLength} characters`} value={v.password} onChange={(x) => set('password', x)} />
        <SelectField label="Role" required placeholder="Choose…" options={roles} value={v.roleCode} hint={description} onChange={(x) => set('roleCode', x)} />
      </div>
    </FormModal>
  );
}

export default function UsersPage() {
  usePageTitle('Users');
  const ref = useReference();
  const { user: me } = useAuth();
  const list = usePagedList((q, s) => api.users.list(q, s));
  const [adding, setAdding] = useState(false);
  const toggle = useAction();

  const columns: Column<ManagedUser>[] = [
    { header: 'Name', cell: (u) => <span className="row"><span className="strong">{u.fullName}</span>{u.id === me?.id && <Badge tone="info">You</Badge>}</span> },
    { header: 'Email', cell: (u) => <ContactLink kind="email" value={u.email} /> },
    { header: 'Phone', cell: (u) => <ContactLink kind="phone" value={u.phone} /> },
    { header: 'Role', cell: (u) => <Badge tone="info">{ref.roleLabel(u.roleCode)}</Badge> },
    { header: 'Status', cell: (u) => <Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Disabled'}</Badge> },
    { header: 'Created', cell: (u) => ref.date(u.createdAt) },
    {
      header: 'Actions',
      cell: (u) => u.id === me?.id ? null : (
        <Button variant="outline" size="sm" icon={<Power size={14} />} loading={toggle.pending}
          onClick={async () => {
            if (await toggle.run(() => api.users.toggleActive(u.id), { success: u.isActive ? 'User disabled' : 'User enabled', failure: 'Could not update user' })) list.reload();
          }}>
          {u.isActive ? 'Disable' : 'Enable'}
        </Button>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader title="Users" subtitle="Staff accounts and roles. Role permissions are managed in the database."
        actions={<Button size="sm" icon={<PlusCircle size={16} />} onClick={() => setAdding(true)}>Add user</Button>} />
      <div className="stat-grid">
        {ref.data?.roles.map((r) => (
          <div key={r.code} className="panel panel-padded">
            <div className="strong">{r.label}</div>
            <p className="muted small">{r.description}</p>
          </div>
        ))}
      </div>
      <FilterBar><SearchInput value={list.search} onChange={list.setSearch} placeholder="Name or email" /></FilterBar>
      <DataTable columns={columns} rows={list.data?.items} rowKey={(u) => u.id} loading={list.loading} error={list.error} onRetry={list.reload}
        emptyMessage="No users found." paging={pagingOf(list)} />
      {adding && <CreateUserModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); list.reload(); }} />}
    </div>
  );
}
