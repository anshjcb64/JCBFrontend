import type { ReactNode } from 'react';
import {
  BarChart3, Building2, CalendarCheck, CreditCard, Fuel, History, LayoutDashboard, MapPin, Receipt, Route,
  Settings, ShieldCheck, Tractor, Users, Wallet,
} from 'lucide-react';
import { PERMISSIONS, type Permission } from './contract';

export interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
  permission: Permission;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Single source for sidebar, mobile drawer, page titles and route permission checks. */
export const NAV_GROUPS: NavGroup[] = [
  { title: 'Overview', items: [{ label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} />, permission: PERMISSIONS.dataRead }] },
  { title: 'Fleet', items: [{ label: 'Vehicles & Rentals', path: '/dashboard/vehicles', icon: <Tractor size={18} />, permission: PERMISSIONS.dataRead }] },
  {
    title: 'Crew',
    items: [
      { label: 'Drivers', path: '/dashboard/drivers', icon: <Users size={18} />, permission: PERMISSIONS.dataRead },
      { label: 'Attendance & Wages', path: '/dashboard/attendance', icon: <CalendarCheck size={18} />, permission: PERMISSIONS.dataRead },
      { label: 'Driver Advances', path: '/dashboard/advances', icon: <CreditCard size={18} />, permission: PERMISSIONS.dataRead },
    ],
  },
  {
    title: 'Clients & Sites',
    items: [
      { label: 'Customers & Receipts', path: '/dashboard/customers', icon: <Building2 size={18} />, permission: PERMISSIONS.dataRead },
      { label: 'Sites & Rates', path: '/dashboard/sites', icon: <MapPin size={18} />, permission: PERMISSIONS.dataRead },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Trips / Chakkar', path: '/dashboard/trips', icon: <Route size={18} />, permission: PERMISSIONS.dataRead },
      { label: 'Fuel', path: '/dashboard/fuel', icon: <Fuel size={18} />, permission: PERMISSIONS.dataRead },
      { label: 'Expenses', path: '/dashboard/expenses', icon: <Receipt size={18} />, permission: PERMISSIONS.dataRead },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Cash & Bank Ledger', path: '/dashboard/finance', icon: <Wallet size={18} />, permission: PERMISSIONS.financeView },
      { label: 'Reports & P&L', path: '/dashboard/reports', icon: <BarChart3 size={18} />, permission: PERMISSIONS.financeView },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Users', path: '/dashboard/users', icon: <ShieldCheck size={18} />, permission: PERMISSIONS.usersManage },
      { label: 'Audit Trail', path: '/dashboard/audit', icon: <History size={18} />, permission: PERMISSIONS.auditView },
      { label: 'Settings', path: '/dashboard/settings', icon: <Settings size={18} />, permission: PERMISSIONS.settingsManage },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

/** The nav item owning a path (longest matching prefix). */
export function findNavItem(pathname: string): NavItem | undefined {
  return ALL_ITEMS.filter((i) => pathname === i.path || pathname.startsWith(`${i.path}/`)).sort((a, b) => b.path.length - a.path.length)[0];
}
