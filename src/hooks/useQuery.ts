'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/lib/http';

export interface QueryState<T> {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

interface Settled<T> {
  requestId: string;
  data: T | undefined;
  error: string | null;
}

/**
 * Loads data with cancellation: a newer request (or unmount) aborts the previous one, so stale
 * responses never overwrite fresh state. Re-runs whenever `key` changes. `loading` is derived
 * (the latest request has not settled yet) instead of being set inside the effect.
 */
export function useQuery<T>(fetcher: (signal: AbortSignal) => Promise<T>, key: string, enabled = true): QueryState<T> {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T>>({ requestId: '', data: undefined, error: null });
  const fetcherRef = useRef(fetcher);
  const requestId = `${key}#${version}`;

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetcherRef
      .current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSettled({ requestId, data, error: null });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setSettled((prev) => ({ requestId, data: prev.data, error: errorMessage(err, 'Failed to load data.') }));
        }
      });
    return () => controller.abort();
  }, [requestId, enabled]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const pending = enabled && settled.requestId !== requestId;
  return { data: settled.data, loading: pending, error: pending ? null : settled.error, reload };
}
