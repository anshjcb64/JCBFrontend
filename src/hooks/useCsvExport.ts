'use client';

import { useCallback } from 'react';
import { downloadCsv, type CsvRow } from '@/lib/csv';
import { useToast } from '@/providers/ToastProvider';

export function useCsvExport() {
  const toast = useToast();
  return useCallback(
    (fileName: string, rows: CsvRow[]) => {
      if (downloadCsv(fileName, rows)) toast.success('Exported', `${rows.length} rows downloaded.`);
      else toast.warning('Nothing to export', 'There are no rows in the current view.');
    },
    [toast]
  );
}
