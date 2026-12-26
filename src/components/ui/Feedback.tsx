'use client';

import type { ReactNode } from 'react';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-banner" role="alert">
      <span className="row">
        <AlertCircle size={18} />
        {message}
      </span>
      {onRetry && (
        <Button variant="outline" size="sm" icon={<RotateCcw size={14} />} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function FullScreenLoader({ label }: { label: string }) {
  return (
    <div className="fullscreen-center">
      <Loader2 size={36} className="spinner" />
      <p className="muted">{label}</p>
    </div>
  );
}

export function ProgressBar({ percent, label }: { percent: number; label?: ReactNode }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className={`progress ${clamped >= 100 ? 'progress-done' : ''}`}>
      <div className="progress-label">
        <span>{label}</span>
        <span>{Math.round(clamped)}%</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}

export function ContactLink({ kind, value }: { kind: 'phone' | 'email'; value?: string | null }) {
  if (!value) return <span className="muted">—</span>;
  const href = kind === 'phone' ? `tel:${value.replace(/[^0-9+]/g, '')}` : `mailto:${value}`;
  return <a href={href}>{value}</a>;
}
