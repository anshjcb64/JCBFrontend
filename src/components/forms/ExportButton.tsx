'use client';

import { Download } from 'lucide-react';
import { Button, toCsvRows, type Column } from '@/components/ui';
import { useCsvExport } from '@/hooks/useCsvExport';

/** Exports the rows currently shown, using the table's own column definitions. */
export function ExportButton<T>({ fileName, columns, rows }: { fileName: string; columns: Column<T>[]; rows: T[] | undefined }) {
  const exportCsv = useCsvExport();
  return (
    <Button variant="outline" size="sm" icon={<Download size={16} />} onClick={() => exportCsv(fileName, toCsvRows(columns, rows ?? []))}>
      Export CSV
    </Button>
  );
}
