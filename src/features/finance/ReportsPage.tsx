'use client';

import { useState } from 'react';
import { Printer } from 'lucide-react';
import { ExportButton } from '@/components/forms/ExportButton';
import { Button, DataTable, DateField, FilterBar, PageHeader, StatCard, TabBar, type Column } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import { LOOKUPS } from '@/lib/contract';
import { addDays, today } from '@/lib/dates';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { DriverPerformance, VehicleProfitability } from '@/types/api';

type Tab = 'pnl' | 'vehicles' | 'drivers';
interface PnlLine { label: string; amount: number; kind: 'revenue' | 'expense' | 'total' }

export default function ReportsPage() {
  usePageTitle('Reports');
  const ref = useReference();
  const [tab, setTab] = useState<Tab>('pnl');
  const [range, setRange] = useState(() => ({ from: addDays(today(), -ref.data!.settings.defaultReportRangeDays), to: today() }));
  const key = `${range.from}:${range.to}`;
  const pnl = useQuery((s) => api.reports.profitLoss(range, s), `pnl:${key}`, tab === 'pnl');
  const vehicles = useQuery((s) => api.reports.vehicleProfitability(range, s), `vp:${key}`, tab === 'vehicles');
  const drivers = useQuery((s) => api.reports.driverPerformance(range, s), `dp:${key}`, tab === 'drivers');

  const pnlLines: PnlLine[] = pnl.data
    ? [
        { label: 'Trip revenue', amount: pnl.data.revenue, kind: 'revenue' },
        { label: 'Driver wages', amount: pnl.data.driverWages, kind: 'expense' },
        ...pnl.data.expenseLines.map((l) => ({ label: ref.transactionTypeLabel(l.transactionTypeCode), amount: l.amount, kind: 'expense' as const })),
        { label: 'Total expenses', amount: pnl.data.totalExpenses, kind: 'total' },
        { label: 'Net profit / (loss)', amount: pnl.data.netProfit, kind: 'total' },
      ]
    : [];

  const pnlColumns: Column<PnlLine>[] = [
    { header: 'Line', cell: (l) => (l.kind === 'total' ? <span className="strong">{l.label}</span> : l.label), csv: (l) => l.label },
    { header: 'Amount', align: 'right', cell: (l) => <span className={l.kind === 'revenue' ? 'text-success strong' : l.kind === 'total' ? 'strong' : undefined}>{ref.money(l.amount)}</span>, csv: (l) => l.amount },
  ];

  const vehicleColumns: Column<VehicleProfitability>[] = [
    { header: 'Vehicle', cell: (v) => <span className="strong">{v.registrationNumber}</span>, csv: (v) => v.registrationNumber },
    { header: 'Type', cell: (v) => ref.label(LOOKUPS.vehicleType, v.vehicleTypeCode), csv: (v) => ref.label(LOOKUPS.vehicleType, v.vehicleTypeCode) },
    { header: 'Revenue', align: 'right', cell: (v) => <span className="text-success">{ref.money(v.revenue)}</span>, csv: (v) => v.revenue },
    { header: 'Fuel', align: 'right', cell: (v) => ref.money(v.fuelCost), csv: (v) => v.fuelCost },
    { header: 'Vehicle exp.', align: 'right', cell: (v) => ref.money(v.vehicleExpenses), csv: (v) => v.vehicleExpenses },
    { header: 'Official', align: 'right', cell: (v) => ref.money(v.officialExpenses), csv: (v) => v.officialExpenses },
    { header: 'Wages', align: 'right', cell: (v) => ref.money(v.driverWages), csv: (v) => v.driverWages },
    { header: 'Profit', align: 'right', cell: (v) => <span className={`strong ${v.profit >= 0 ? 'text-success' : 'text-danger'}`}>{ref.money(v.profit)}</span>, csv: (v) => v.profit },
  ];

  const driverColumns: Column<DriverPerformance>[] = [
    { header: 'Driver', cell: (d) => <span className="strong">{d.driverName}</span>, csv: (d) => d.driverName },
    { header: 'Present / days', align: 'right', cell: (d) => `${d.presentDays} / ${d.attendanceDays}`, csv: (d) => `${d.presentDays}/${d.attendanceDays}` },
    { header: 'Chakkars', align: 'right', cell: (d) => ref.number(d.chakkars), csv: (d) => d.chakkars },
    { header: 'Avg / day', align: 'right', cell: (d) => ref.number(d.averageChakkarPerDay), csv: (d) => d.averageChakkarPerDay },
    { header: 'Wages', align: 'right', cell: (d) => ref.money(d.wages), csv: (d) => d.wages },
    { header: 'Advances', align: 'right', cell: (d) => <span className="text-danger">{ref.money(d.advances)}</span>, csv: (d) => d.advances },
    { header: 'Net payable', align: 'right', cell: (d) => <span className="strong">{ref.money(d.netPayable)}</span>, csv: (d) => d.netPayable },
  ];

  return (
    <div className="page">
      <PageHeader title="Reports & P&L" subtitle={`${ref.date(range.from)} – ${ref.date(range.to)}`}
        actions={<>
          <Button variant="outline" size="sm" icon={<Printer size={16} />} onClick={() => window.print()}>Print</Button>
          {tab === 'pnl' && <ExportButton fileName="profit_loss" columns={pnlColumns} rows={pnlLines} />}
          {tab === 'vehicles' && <ExportButton fileName="vehicle_profitability" columns={vehicleColumns} rows={vehicles.data} />}
          {tab === 'drivers' && <ExportButton fileName="driver_performance" columns={driverColumns} rows={drivers.data} />}
        </>} />
      <FilterBar>
        <DateField label="From" max={range.to} value={range.from} onChange={(from) => setRange((r) => ({ ...r, from }))} />
        <DateField label="To" min={range.from} value={range.to} onChange={(to) => setRange((r) => ({ ...r, to }))} />
      </FilterBar>
      <TabBar tabs={[{ key: 'pnl', label: 'Profit & loss' }, { key: 'vehicles', label: 'Vehicle profitability' }, { key: 'drivers', label: 'Driver performance' }]} active={tab} onChange={setTab} />

      {tab === 'pnl' && (
        <>
          {pnl.data && (
            <div className="stat-grid">
              <StatCard title="Revenue" value={ref.money(pnl.data.revenue)} tone="success" />
              <StatCard title="Expenses" value={ref.money(pnl.data.totalExpenses)} tone="danger" />
              <StatCard title="Net profit" value={ref.money(pnl.data.netProfit)} tone={pnl.data.netProfit >= 0 ? 'primary' : 'danger'} />
            </div>
          )}
          <DataTable columns={pnlColumns} rows={pnl.data ? pnlLines : undefined} rowKey={(l) => l.label} loading={pnl.loading} error={pnl.error} onRetry={pnl.reload} emptyMessage="No data for this period." />
        </>
      )}
      {tab === 'vehicles' && <DataTable columns={vehicleColumns} rows={vehicles.data} rowKey={(v) => v.vehicleId} loading={vehicles.loading} error={vehicles.error} onRetry={vehicles.reload} emptyMessage="No vehicles." />}
      {tab === 'drivers' && <DataTable columns={driverColumns} rows={drivers.data} rowKey={(d) => d.driverId} loading={drivers.loading} error={drivers.error} onRetry={drivers.reload} emptyMessage="No drivers." />}
    </div>
  );
}
