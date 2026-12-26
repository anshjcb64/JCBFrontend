'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowRight, CalendarCheck, Route, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { RequirePermission } from '@/components/layout/RequirePermission';
import { Badge, DataTable, ErrorBanner, PageHeader, ProgressBar, StatCard, type Column } from '@/components/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import { LOOKUPS, PERMISSIONS } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import type { CodeCount, Trip } from '@/types/api';

const RECENT_TRIPS = 5;

function CountList({ title, counts, labelOf }: { title: string; counts: CodeCount[]; labelOf: (code: string) => string }) {
  return (
    <div className="panel panel-padded">
      <div className="panel-title">{title}</div>
      {counts.length === 0 ? <p className="muted">No records yet.</p> : counts.map((c) => (
        <div key={c.code} className="list-row"><span>{labelOf(c.code)}</span><span className="strong">{c.count}</span></div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  usePageTitle('Dashboard');
  const { user, can } = useAuth();
  const ref = useReference();
  const ops = useQuery((s) => api.dashboard.operations(s), 'ops');
  const finance = useQuery((s) => api.dashboard.finance(s), 'finance', can(PERMISSIONS.financeView));
  const trips = useQuery((s) => api.trips.list({ pageSize: RECENT_TRIPS }, s), 'recent-trips');

  const tripColumns: Column<Trip>[] = [
    { header: 'Date', cell: (t) => ref.date(t.tripDate) },
    { header: 'Vehicle', cell: (t) => <span className="strong">{t.vehicleRegistration}</span> },
    { header: 'Driver', cell: (t) => t.driverName },
    { header: 'Site', cell: (t) => t.siteName },
    { header: 'Chakkar', align: 'right', cell: (t) => t.chakkarCount },
    { header: 'Amount', align: 'right', cell: (t) => ref.money(t.totalAmount) },
  ];

  const o = ops.data;
  const f = finance.data;

  return (
    <div className="page">
      <PageHeader title={`Welcome, ${user?.name ?? ''}`} subtitle={o ? `Today · ${ref.date(o.today)}` : undefined} />
      {ops.error && <ErrorBanner message={ops.error} onRetry={ops.reload} />}

      {o && o.expiringDocuments.length > 0 && (
        <div className="panel alert-panel">
          <div className="panel-title"><span className="row"><AlertTriangle size={18} className="text-warning" /> Documents needing attention ({o.expiringDocuments.length})</span></div>
          {o.expiringDocuments.map((d) => (
            <div key={`${d.vehicleId}-${d.documentTypeCode}-${d.expiryDate}`} className="list-row">
              <span>{d.registrationNumber} — {ref.label(LOOKUPS.documentType, d.documentTypeCode)} {d.isExpired ? 'expired' : 'expires'} {ref.date(d.expiryDate)}</span>
              <Badge tone={d.isExpired ? 'danger' : 'warning'}>{d.isExpired ? 'Expired' : 'Expiring'}</Badge>
            </div>
          ))}
        </div>
      )}

      {o && (
        <div className="stat-grid">
          <StatCard title="Chakkars today" value={ref.number(o.todayChakkars)} subtitle={`${ref.number(o.monthChakkars)} this month`} icon={<Route size={18} />} />
          <StatCard title="Drivers present" value={o.driversPresent} subtitle={`${o.driversAbsent} absent today`} icon={<CalendarCheck size={18} />} tone="success" />
        </div>
      )}

      <RequirePermission permission={PERMISSIONS.financeView}>
        {finance.error && <ErrorBanner message={finance.error} onRetry={finance.reload} />}
        {f && (
          <div className="stat-grid">
            <StatCard title="Revenue (all time)" value={ref.money(f.lifetimeRevenue)} icon={<TrendingUp size={18} />} tone="success" />
            <StatCard title="Expenses (all time)" value={ref.money(f.lifetimeExpenses)} subtitle="Includes driver wages" icon={<TrendingDown size={18} />} tone="danger" />
            <StatCard title="Net profit" value={ref.money(f.lifetimeNetProfit)} tone={f.lifetimeNetProfit >= 0 ? 'primary' : 'danger'} />
            <StatCard title="Customer receivable" value={ref.money(f.position.customerReceivable)} subtitle={`Advances held ${ref.money(f.position.customerAdvances)}`} tone="warning" />
            {f.position.liquidity.map((l) => (
              <StatCard key={l.settlementAccount} title={`${l.settlementAccount} balance`} value={ref.money(l.balance)} icon={<Wallet size={18} />} />
            ))}
            <StatCard title="Rental owners payable" value={ref.money(f.position.rentalPayable)} tone="danger" />
          </div>
        )}
      </RequirePermission>

      {o && (
        <div className="two-column">
          <div className="panel panel-padded">
            <div className="panel-title">Open sites <Link href="/dashboard/sites" className="small row">View all <ArrowRight size={14} /></Link></div>
            {o.openSites.length === 0 ? <p className="muted">No open sites.</p> : o.openSites.map((s) => (
              <div key={s.siteId} className="mb-md">
                <div className="row-between small"><span className="strong">{s.siteName}</span><span className="muted">{s.customerName}</span></div>
                <ProgressBar percent={s.progressPercent} label={`${s.completed} / ${s.target} chakkar`} />
              </div>
            ))}
          </div>
          <CountList title="Vehicles by status" counts={o.vehiclesByStatus} labelOf={(c) => ref.label(LOOKUPS.vehicleStatus, c)} />
          <CountList title="Fleet ownership" counts={o.vehiclesByOwnership} labelOf={(c) => ref.label(LOOKUPS.ownershipType, c)} />
          <CountList title="Sites by status" counts={o.sitesByStatus} labelOf={ref.siteStatusLabel} />
        </div>
      )}

      <div className="panel-title">Recent trips <Link href="/dashboard/trips" className="small">All trips</Link></div>
      <DataTable columns={tripColumns} rows={trips.data?.items} rowKey={(t) => t.id} loading={trips.loading} error={trips.error} onRetry={trips.reload} emptyMessage="No trips logged yet." />
    </div>
  );
}
