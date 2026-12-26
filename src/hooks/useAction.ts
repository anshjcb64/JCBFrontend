'use client';

import { useCallback, useState } from 'react';
import { errorMessage } from '@/lib/http';
import { useToast } from '@/providers/ToastProvider';

interface ActionMessages {
  success: string;
  successDetail?: string;
  failure: string;
}

/** Runs a mutation with a pending flag and success/failure toasts. Resolves to true on success. */
export function useAction() {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (action: () => Promise<unknown>, messages: ActionMessages): Promise<boolean> => {
      setPending(true);
      try {
        await action();
        toast.success(messages.success, messages.successDetail);
        return true;
      } catch (err: unknown) {
        toast.error(messages.failure, errorMessage(err));
        return false;
      } finally {
        setPending(false);
      }
    },
    [toast]
  );

  return { run, pending };
}
