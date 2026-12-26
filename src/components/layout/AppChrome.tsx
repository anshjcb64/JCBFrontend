'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X } from 'lucide-react';
import { ContactLink } from '@/components/ui';
import { findNavItem } from '@/lib/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import { NavMenu } from './NavMenu';

export function Sidebar() {
  return (
    <aside className="sidebar">
      <NavMenu />
    </aside>
  );
}

export function Topbar() {
  const pathname = usePathname();
  const { logout } = useAuth();
  const settings = useReference().data?.settings;
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  return (
    <>
      <header className="panel topbar">
        <div className="topbar-left">
          <button type="button" className="icon-btn mobile-only" aria-label="Open menu" onClick={() => setDrawerOpen(true)}>
            <Menu size={20} />
          </button>
          <div>
            <div className="topbar-title">{findNavItem(pathname)?.label}</div>
            {settings?.tagline && <div className="topbar-subtitle desktop-only">{settings.tagline}</div>}
          </div>
        </div>
        <div className="topbar-right">
          <button type="button" className="icon-btn icon-btn-danger" aria-label="Sign out" title="Sign out" onClick={logout}>
            <LogOut size={16} />
          </button>
        </div>
      </header>
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <div className="drawer">
            <div className="drawer-header">
              <span className="muted small">Menu</span>
              <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setDrawerOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <NavMenu onNavigate={() => setDrawerOpen(false)} />
          </div>
        </>
      )}
    </>
  );
}

/** Organisation contacts from app_setting; rows without a value are hidden. */
export function Footer() {
  const settings = useReference().data?.settings;
  if (!settings) return null;
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} {settings.companyName}</span>
      <span className="footer-group">
        {settings.dispatchPhone && <span>Dispatch: <ContactLink kind="phone" value={settings.dispatchPhone} /></span>}
        {settings.operationsEmail && <span>Operations: <ContactLink kind="email" value={settings.operationsEmail} /></span>}
        {settings.supportEmail && <span>Support: <ContactLink kind="email" value={settings.supportEmail} /></span>}
      </span>
    </footer>
  );
}
