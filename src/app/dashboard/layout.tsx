'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Footer, Sidebar, Topbar } from '@/components/layout/AppChrome';
import { RequirePermission } from '@/components/layout/RequirePermission';
import { ErrorBanner, FullScreenLoader } from '@/components/ui';
import { PERMISSIONS } from '@/lib/contract';
import { findNavItem } from '@/lib/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { ReferenceDataProvider, useReference } from '@/providers/ReferenceDataProvider';

/** Waits for reference data so every screen renders with database-driven lists and labels. */
function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data, error, reload } = useReference();

  if (error) {
    return (
      <div className="fullscreen-center">
        <ErrorBanner message={error} onRetry={reload} />
      </div>
    );
  }
  if (!data) return <FullScreenLoader label="Loading workspace…" />;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <Topbar />
        <main className="app-content">
          <RequirePermission permission={findNavItem(pathname)?.permission ?? PERMISSIONS.dataRead} page>
            {children}
          </RequirePermission>
        </main>
        <Footer />
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace('/');
  }, [loading, user, router]);

  if (loading || !user) return <FullScreenLoader label="Checking your session…" />;

  return (
    <ReferenceDataProvider>
      <Shell>{children}</Shell>
    </ReferenceDataProvider>
  );
}
