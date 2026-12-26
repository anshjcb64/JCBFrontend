'use client';

import { DateField, NumberField, SelectField, TextField } from '@/components/ui';
import { today } from '@/lib/dates';
import { blankToUndefined, toNumber } from '@/hooks/useForm';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { MoneyInput } from '@/types/api';

/** Form state for the fields every money movement shares. */
export interface MoneyFormValues {
  date: string;
  amount: string;
  paymentModeCode: string;
  referenceNumber: string;
  remarks: string;
}

export const emptyMoney = (amount = ''): MoneyFormValues => ({ date: today(), amount, paymentModeCode: '', referenceNumber: '', remarks: '' });

export const toMoneyInput = (v: MoneyFormValues): MoneyInput => ({
  date: v.date,
  amount: toNumber(v.amount),
  paymentModeCode: v.paymentModeCode,
  referenceNumber: blankToUndefined(v.referenceNumber),
  remarks: blankToUndefined(v.remarks),
});

interface MoneyFieldsProps {
  value: MoneyFormValues;
  onChange: (value: MoneyFormValues) => void;
  /** Hide the amount when it is computed elsewhere (e.g. litres × rate). */
  showAmount?: boolean;
  amountLabel?: string;
}

/** Date, amount, payment mode, reference and remarks — reused by every financial form. */
export function MoneyFields({ value, onChange, showAmount = true, amountLabel = 'Amount' }: MoneyFieldsProps) {
  const { data } = useReference();
  const set = <K extends keyof MoneyFormValues>(k: K, v: MoneyFormValues[K]) => onChange({ ...value, [k]: v });
  const modes = (data?.paymentModes ?? []).map((m) => ({ value: m.code, label: m.label }));

  return (
    <>
      <div className="form-grid">
        <DateField label="Date" required value={value.date} onChange={(v) => set('date', v)} />
        {showAmount && <NumberField label={amountLabel} required min={0.01} value={value.amount} onChange={(v) => set('amount', v)} />}
        <SelectField label="Payment mode" required placeholder="Choose…" options={modes} value={value.paymentModeCode} onChange={(v) => set('paymentModeCode', v)} />
        <TextField label="Reference / UTR" maxLength={100} value={value.referenceNumber} onChange={(v) => set('referenceNumber', v)} />
      </div>
      <TextField label="Remarks" maxLength={500} value={value.remarks} onChange={(v) => set('remarks', v)} />
    </>
  );
}
