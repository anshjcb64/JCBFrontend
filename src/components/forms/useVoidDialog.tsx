'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui';
import { useAction } from '@/hooks/useAction';

interface VoidOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancel: (id: string, reason: string) => Promise<void>;
  onDone: () => void;
}

/** Reason-required void confirmation shared by every cancellable record. */
export function useVoidDialog({ title, message, confirmLabel = 'Void record', cancel, onDone }: VoidOptions) {
  const [targetId, setTargetId] = useState<string | null>(null);
  const { run, pending } = useAction();

  const dialog = (
    <ConfirmDialog
      open={targetId !== null}
      title={title}
      message={message}
      confirmLabel={confirmLabel}
      requireReason
      pending={pending}
      onClose={() => setTargetId(null)}
      onConfirm={async (reason) => {
        if (targetId && (await run(() => cancel(targetId, reason), { success: 'Record voided', failure: 'Could not void record' }))) {
          setTargetId(null);
          onDone();
        }
      }}
    />
  );

  return { openVoid: setTargetId, voidDialog: dialog };
}
