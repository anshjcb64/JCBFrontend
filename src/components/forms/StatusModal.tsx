'use client';

import { useState } from 'react';
import { FormModal, SelectField } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import type { SelectOption } from '@/providers/ReferenceDataProvider';

interface StatusModalProps {
  title: string;
  current: string;
  options: SelectOption[];
  onClose: () => void;
  save: (statusCode: string) => Promise<void>;
  onSaved: () => void;
}

/** Change the status of a record to another value from its lookup table. */
export function StatusModal({ title, current, options, onClose, save, onSaved }: StatusModalProps) {
  const [value, setValue] = useState(current);
  const { run, pending } = useAction();
  return (
    <FormModal open title={title} size="sm" submitLabel="Save status" pending={pending} onClose={onClose}
      onSubmit={async () => {
        if (await run(() => save(value), { success: 'Status updated', failure: 'Could not update status' })) onSaved();
      }}>
      <SelectField label="Status" required options={options} value={value} onChange={setValue} />
    </FormModal>
  );
}
