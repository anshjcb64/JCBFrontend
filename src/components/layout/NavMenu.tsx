'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { NAV_GROUPS, findNavItem } from '@/lib/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { useReference } from '@/providers/ReferenceDataProvider';
import { Brand } from './Brand';

/** Brand, signed-in user, permitted navigation and sign-out — shared by the sidebar and mobile drawer. */
export function NavMenu({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, can, logout } = useAuth();
  const settings = useReference().data?.settings;
  const active = findNavItem(pathname);

  return (
    <>
      {settings && (
        <div className="mb-lg" onClick={onNavigate}>
          <Brand name={settings.companyName} tagline={settings.tagline} href="/dashboard" />
        </div>
      )}
      {user && (
        <div className="user-card">
          <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
          <span className="user-card-text">
            <span className="user-card-name" title={user.email}>{user.name}</span>
            <Badge tone="info">{user.roleLabel}</Badge>
          </span>
        </div>
      )}
      <nav className="nav">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((i) => can(i.permission));
          if (items.length === 0) return null;
          return (
            <div key={group.title} className="nav-group">
              <span className="nav-group-title">{group.title}</span>
              {items.map((item) => (
                <Link key={item.path} href={item.path} onClick={onNavigate}
                  className={`nav-link ${active?.path === item.path ? 'nav-link-active' : ''}`}>
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </div>
          );
        })}
      </nav>
      <Button variant="outline" block icon={<LogOut size={16} />} onClick={logout} className="mt-lg">
        Sign out
      </Button>
    </>
  );
}
