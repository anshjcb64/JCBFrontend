'use client';

import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui';

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="fullscreen-center">
      <div className="panel center-card">
        <AlertTriangle size={40} className="text-danger" />
        <h2>Something went wrong</h2>
        <p className="muted">{error.message || 'An unexpected error interrupted this screen.'}</p>
        <div className="row">
          <Button icon={<RotateCcw size={16} />} onClick={reset}>Try again</Button>
          <Link href="/dashboard" className="btn btn-outline btn-md"><Home size={16} /> Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
