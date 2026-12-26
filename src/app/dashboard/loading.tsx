import { Loader2 } from 'lucide-react';

export default function DashboardLoading() {
  return (
    <div className="table-state">
      <Loader2 size={28} className="spinner" />
      Loading…
    </div>
  );
}
