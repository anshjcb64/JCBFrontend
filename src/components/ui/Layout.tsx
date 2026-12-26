'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions no-print">{actions}</div>}
    </div>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="panel filter-bar no-print">{children}</div>;
}

export interface TabOption<K extends string> {
  key: K;
  label: string;
}

export function TabBar<K extends string>({ tabs, active, onChange }: { tabs: TabOption<K>[]; active: K; onChange: (key: K) => void }) {
  return (
    <div className="tab-bar" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={t.key === active}
          className={`tab-btn ${t.key === active ? 'tab-btn-active' : ''}`} onClick={() => onChange(t.key)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
  onClick?: () => void;
}

export function StatCard({ title, value, subtitle, icon, tone = 'primary', onClick }: StatCardProps) {
  return (
    <div className={`panel stat-card tone-${tone} ${onClick ? 'stat-card-clickable' : ''}`} onClick={onClick}>
      <div className="stat-card-head">
        <span>{title}</span>
        {icon && <span className="stat-card-icon">{icon}</span>}
      </div>
      <div className="stat-card-value">{value}</div>
      {subtitle && <div className="stat-card-subtitle">{subtitle}</div>}
    </div>
  );
}

const SEARCH_DEBOUNCE_MS = 350;

/** Debounced search box; parent receives the value after typing pauses. */
export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (draft === value) return;
    const timer = setTimeout(() => onChange(draft), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, value, onChange]);

  return (
    <label className="field field-grow">
      <span className="field-label">Search</span>
      <span className="input-icon-wrap">
        <Search size={16} />
        <input className="input" value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} />
        {draft && (
          <button type="button" className="input-clear" aria-label="Clear search" onClick={() => { setDraft(''); onChange(''); }}>
            <X size={16} />
          </button>
        )}
      </span>
    </label>
  );
}
