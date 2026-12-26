'use client';

import type { InputHTMLAttributes, ReactNode } from 'react';
import type { SelectOption } from '@/providers/ReferenceDataProvider';

interface FieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  children: ReactNode;
}

/** Label + control + hint wrapper used by every input. */
export function Field({ label, required, hint, className, children }: FieldProps) {
  return (
    <label className={`field ${className ?? ''}`}>
      <span className="field-label">
        {label}
        {required && <span className="field-required">*</span>}
      </span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

type BaseInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  fieldClassName?: string;
};

export function TextField({ label, value, onChange, hint, required, fieldClassName, className, ...rest }: BaseInputProps) {
  return (
    <Field label={label} required={required} hint={hint} className={fieldClassName}>
      <input className={`input ${className ?? ''}`} value={value} required={required} onChange={(e) => onChange(e.target.value)} {...rest} />
    </Field>
  );
}

export function NumberField(props: BaseInputProps) {
  return <TextField type="number" inputMode="decimal" step="any" min={0} {...props} />;
}

export function DateField(props: BaseInputProps) {
  return <TextField type="date" {...props} />;
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  /** Adds a first, empty option (e.g. "All", "None" or "Choose…"). */
  placeholder?: string;
  required?: boolean;
  hint?: string;
  disabled?: boolean;
  fieldClassName?: string;
}

export function SelectField({ label, value, onChange, options, placeholder, required, hint, disabled, fieldClassName }: SelectFieldProps) {
  return (
    <Field label={label} required={required} hint={hint} className={fieldClassName}>
      <select className="input" value={value} required={required} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="fieldset">
      <legend className="fieldset-legend">{legend}</legend>
      {children}
    </fieldset>
  );
}
