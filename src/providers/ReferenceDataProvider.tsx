'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/http';
import type { LookupTable } from '@/lib/contract';
import type { LookupItem, ReferenceData } from '@/types/api';

export interface SelectOption {
  value: string;
  label: string;
}

interface ReferenceState {
  data: ReferenceData | null;
  error: string | null;
  reload: () => Promise<void>;
  /** Options for a lookup table, in the database's sort order. */
  options: (table: LookupTable) => SelectOption[];
  /** Display label for a code in a lookup table (falls back to the code). */
  label: (table: LookupTable, code?: string | null) => string;
  paymentModeLabel: (code?: string | null) => string;
  transactionTypeLabel: (code?: string | null) => string;
  siteStatusLabel: (code?: string | null) => string;
  roleLabel: (code?: string | null) => string;
  money: (value?: number | null) => string;
  number: (value?: number | null) => string;
  date: (value?: string | null) => string;
  dateTime: (value?: string | null) => string;
}

const ReferenceContext = createContext<ReferenceState | null>(null);

const labelOf = (items: { code: string; label: string }[] | undefined, code?: string | null) =>
  (code && items?.find((i) => i.code === code)?.label) || code || '—';

/** Loads every list, label, currency and locale from /reference-data once per session. */
export function ReferenceDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ReferenceData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setError(null);
      setData(await api.referenceData());
    } catch (err: unknown) {
      setError(errorMessage(err, 'Could not load reference data.'));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api
      .referenceData(controller.signal)
      .then(setData)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(err, 'Could not load reference data.'));
      });
    return () => controller.abort();
  }, []);

  const value = useMemo<ReferenceState>(() => {
    const locale = data?.settings.locale;
    const currency = data?.settings.currencyCode;
    const moneyFormat = currency ? new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 2 }) : null;
    const numberFormat = new Intl.NumberFormat(locale);
    const dateFormat = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' });
    const dateTimeFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
    const lookup = (table: LookupTable): LookupItem[] => data?.lookups[table] ?? [];

    return {
      data,
      error,
      reload,
      options: (table) => lookup(table).map((i) => ({ value: i.code, label: i.label })),
      label: (table, code) => labelOf(lookup(table), code),
      paymentModeLabel: (code) => labelOf(data?.paymentModes, code),
      transactionTypeLabel: (code) => labelOf(data?.transactionTypes, code),
      siteStatusLabel: (code) => labelOf(data?.siteStatuses, code),
      roleLabel: (code) => labelOf(data?.roles, code),
      money: (v) => (moneyFormat ? moneyFormat.format(v ?? 0) : numberFormat.format(v ?? 0)),
      number: (v) => numberFormat.format(v ?? 0),
      // Date-only strings are parsed as local dates so they never shift across time zones.
      date: (v) => (v ? dateFormat.format(v.length === 10 ? new Date(`${v}T00:00:00`) : new Date(v)) : '—'),
      dateTime: (v) => (v ? dateTimeFormat.format(new Date(v)) : '—'),
    };
  }, [data, error, reload]);

  return <ReferenceContext.Provider value={value}>{children}</ReferenceContext.Provider>;
}

export function useReference(): ReferenceState {
  const ctx = useContext(ReferenceContext);
  if (!ctx) throw new Error('useReference must be used inside ReferenceDataProvider');
  return ctx;
}
