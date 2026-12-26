'use client';

import { ErrorBanner } from '@/components/ui';

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorBanner message={error.message || 'This screen could not be displayed.'} onRetry={reset} />;
}
