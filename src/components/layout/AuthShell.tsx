'use client';

import type { ReactNode } from 'react';
import { ContactLink } from '@/components/ui';
import { useQuery } from '@/hooks/useQuery';
import { api } from '@/lib/api';
import type { PublicSettings } from '@/types/api';
import { Brand } from './Brand';

/** Card layout for sign-in screens; branding and support contacts come from /auth/status. */
export function AuthShell({ subtitle, children }: { subtitle: string; children: (settings: PublicSettings) => ReactNode }) {
  const { data: settings, error } = useQuery(() => api.auth.status(), 'auth-status');

  return (
    <div className="auth-wrapper">
      <div className="panel auth-card">
        {error && <div className="error-banner">{error}</div>}
        {settings && (
          <>
            <div className="auth-header">
              <Brand name={settings.companyName} tagline={settings.tagline} href="/" />
              <p className="muted small">{subtitle}</p>
            </div>
            {children(settings)}
            {(settings.supportPhone || settings.supportEmail) && (
              <div className="auth-footer">
                {settings.supportPhone && <ContactLink kind="phone" value={settings.supportPhone} />}
                {settings.supportEmail && <ContactLink kind="email" value={settings.supportEmail} />}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
