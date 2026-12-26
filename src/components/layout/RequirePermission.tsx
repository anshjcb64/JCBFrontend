'use client';

import type { ReactNode } from 'react';
import { ShieldOff } from 'lucide-react';
import type { Permission } from '@/lib/contract';
import { useAuth } from '@/providers/AuthProvider';

/** Renders children only for users holding the permission; otherwise an explanation (routes) or nothing (actions). */
export function RequirePermission({ permission, page, children }: { permission: Permission; page?: boolean; children: ReactNode }) {
  const { can } = useAuth();
  if (can(permission)) return <>{children}</>;
  if (!page) return null;
  return (
    <div className="panel center-card my-xl">
      <ShieldOff size={36} className="text-warning" />
      <h2>Access restricted</h2>
      <p className="muted">Your role does not include access to this screen. Ask an administrator if you need it.</p>
    </div>
  );
}
