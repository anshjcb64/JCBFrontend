export type CsvRow = Record<string, string | number | boolean | null | undefined>;

/** Downloads rows as a UTF-8 CSV file. Returns false when there is nothing to export. */
export function downloadCsv(fileName: string, rows: CsvRow[]): boolean {
  if (rows.length === 0) return false;
  const headers = Object.keys(rows[0]);
  const escape = (value: CsvRow[string]) => `"${(value ?? '').toString().replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(','), ...rows.map((row) => headers.map((h) => escape(row[h])).join(','))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}
