'use client';

import { useCallback, useState } from 'react';

/** Minimal controlled-form state: values, a typed setter and reset. */
export function useForm<T extends object>(initial: T) {
  const [values, setValues] = useState<T>(initial);

  const set = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
  }, []);

  const reset = useCallback((next: T) => setValues(next), []);

  return { values, set, reset, setValues };
}

/** Converts form strings to API values: blank → undefined, numbers parsed. */
export const blankToUndefined = (value: string): string | undefined => (value.trim() === '' ? undefined : value.trim());
export const toNumber = (value: string): number => (value.trim() === '' ? 0 : Number(value));
export const toOptionalNumber = (value: string): number | undefined => (value.trim() === '' ? undefined : Number(value));
