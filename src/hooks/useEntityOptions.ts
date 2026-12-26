'use client';

import { useMemo } from 'react';
import { api } from '@/lib/api';
import { useReference, type SelectOption } from '@/providers/ReferenceDataProvider';
import type { PagedResult } from '@/types/api';
import { useQuery } from './useQuery';

/** Loads up to the API's page limit of active records for dropdowns. */
function useAll<T>(key: string, fetcher: (pageSize: number, signal: AbortSignal) => Promise<PagedResult<T>>) {
  const max = useReference().data?.maxPageSize;
  return useQuery((signal) => fetcher(max!, signal), `${key}:${max}`, Boolean(max));
}

export function useVehicleOptions() {
  const q = useAll('vehicles', (pageSize, s) => api.vehicles.list({ pageSize }, s));
  const options = useMemo<SelectOption[]>(() => (q.data?.items ?? []).map((v) => ({ value: v.id, label: v.registrationNumber })), [q.data]);
  return { vehicles: q.data?.items ?? [], options };
}

export function useDriverOptions() {
  const q = useAll('drivers', (pageSize, s) => api.drivers.list({ pageSize }, s));
  const options = useMemo<SelectOption[]>(() => (q.data?.items ?? []).map((d) => ({ value: d.id, label: d.fullName })), [q.data]);
  return { drivers: q.data?.items ?? [], options };
}

export function useCustomerOptions() {
  const q = useAll('customers', (pageSize, s) => api.customers.list({ pageSize }, s));
  const options = useMemo<SelectOption[]>(() => (q.data?.items ?? []).map((c) => ({ value: c.id, label: c.contactName })), [q.data]);
  return { customers: q.data?.items ?? [], options };
}

export function useSiteOptions() {
  const q = useAll('sites', (pageSize, s) => api.sites.list({ pageSize }, s));
  const options = useMemo<SelectOption[]>(() => (q.data?.items ?? []).map((s) => ({ value: s.id, label: `${s.siteName} · ${s.customerName}` })), [q.data]);
  return { sites: q.data?.items ?? [], options };
}

/** Active expense categories of one group, from reference data. */
export function useExpenseCategoryOptions(group: string): SelectOption[] {
  const { data } = useReference();
  return useMemo(
    () => (data?.expenseCategories ?? []).filter((c) => c.group === group && c.isActive).map((c) => ({ value: String(c.id), label: c.name })),
    [data, group]
  );
}
