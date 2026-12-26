'use client';

import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Inbox, Loader2 } from 'lucide-react';
import type { CsvRow } from '@/lib/csv';
import { Button } from './Button';
import { ErrorBanner } from './Feedback';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  /** Value used when exporting to CSV; omit to leave the column out of exports. */
  csv?: (row: T) => CsvRow[string];
  align?: 'right';
}

interface Paging {
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyMessage: string;
  paging?: Paging;
}

/** Column-driven table used by every list screen: loading, error, empty and paging states included. */
export function DataTable<T>({ columns, rows, rowKey, loading, error, onRetry, emptyMessage, paging }: DataTableProps<T>) {
  if (error) return <ErrorBanner message={error} onRetry={onRetry} />;

  return (
    <div className="panel">
      {loading && !rows ? (
        <div className="table-state">
          <Loader2 size={28} className="spinner" />
          Loading…
        </div>
      ) : !rows || rows.length === 0 ? (
        <div className="table-state">
          <Inbox size={30} />
          {emptyMessage}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.header} className={c.align === 'right' ? 'align-right' : undefined}>{c.header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((c) => (
                    <td key={c.header} className={c.align === 'right' ? 'align-right' : undefined}>{c.cell(row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {paging && paging.totalCount > 0 && (
        <div className="pagination no-print">
          <span>
            Page {paging.page} of {Math.max(paging.totalPages, 1)} · {paging.totalCount} records
          </span>
          <span className="row">
            <Button variant="outline" size="sm" icon={<ChevronLeft size={14} />} disabled={paging.page <= 1 || loading}
              onClick={() => paging.onPageChange(paging.page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={paging.page >= paging.totalPages || loading}
              onClick={() => paging.onPageChange(paging.page + 1)}>Next <ChevronRight size={14} /></Button>
          </span>
        </div>
      )}
    </div>
  );
}

/** Rows for CSV export built from the same column definitions as the table. */
export function toCsvRows<T>(columns: Column<T>[], rows: T[]): CsvRow[] {
  const exportable = columns.filter((c) => c.csv);
  return rows.map((row) => Object.fromEntries(exportable.map((c) => [c.header, c.csv!(row)])));
}

/** Paging props from a usePagedList state. */
export function pagingOf(list: { data?: { page: number; totalPages: number; totalCount: number }; setPage: (p: number) => void }): Paging | undefined {
  return list.data
    ? { page: list.data.page, totalPages: list.data.totalPages, totalCount: list.data.totalCount, onPageChange: list.setPage }
    : undefined;
}
