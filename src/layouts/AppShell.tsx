import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Box,
  Cpu,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { usePlatformStore } from '../store/usePlatformStore';

interface AppShellProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ title, subtitle, actions, children }) => {
  const { id } = useParams();
  const location = useLocation();
  const weddings = usePlatformStore((s) => s.weddings);
  const activeWeddingId = usePlatformStore((s) => s.activeWeddingId);
  const user = usePlatformStore((s) => s.user);
  const logout = usePlatformStore((s) => s.logout);
  const wid = id || activeWeddingId || weddings[0]?.weddingId;
  const wedding = weddings.find((w) => w.weddingId === wid) ?? weddings[0];

  const navItems = [
    { label: 'Home', to: '/', icon: Home },
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Guests', to: `/weddings/${wid}/guests`, icon: Users },
    { label: 'Venue', to: `/weddings/${wid}/venue`, icon: MapPin },
    { label: 'Requests', to: `/weddings/${wid}/requirements`, icon: ShieldAlert },
    { label: 'Optimize', to: `/weddings/${wid}/optimize`, icon: Cpu },
    { label: '3D Plan', to: `/weddings/${wid}/seating-plan`, icon: Box },
    { label: 'Report', to: `/weddings/${wid}/report`, icon: FileText },
  ];

  return (
    <div className="min-h-screen px-3 py-4 sm:px-6">
      <div className="mx-auto max-w-[1440px] space-y-5">
        {/* Glass Top Navigation Bar */}
        <header className="no-print glass-card flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="flex flex-1 items-center justify-center gap-1 overflow-x-auto py-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-[#783CEB] to-[#9657F8] text-white shadow-pill'
                      : 'text-[#4B3A5C] hover:bg-[#E9D9FF]/60 hover:text-[#21152E]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {wedding && (
              <span className="hidden rounded-full bg-[#E9D9FF]/70 px-3 py-1 text-[11px] font-semibold text-[#5B21B6] md:inline">
                {wedding.name}
              </span>
            )}
            {user ? (
              <button
                onClick={logout}
                className="btn-cream inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs"
                title={`Signed in as ${user.email}`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link to="/login" className="btn-cream rounded-full px-3.5 py-1.5 text-xs font-semibold">
                  Login
                </Link>
                <Link to="/register" className="btn-purple rounded-full px-3.5 py-1.5 text-xs">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Page Title Strip */}
        {(title || actions) && (
          <div className="flex flex-col justify-between gap-3 px-1 sm:flex-row sm:items-end">
            <div>
              {title && <h1 className="text-2xl font-bold text-[#21152E] sm:text-3xl">{title}</h1>}
              {subtitle && <p className="mt-0.5 text-sm text-[#6B5B78]">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        )}

        <main>{children}</main>
      </div>
    </div>
  );
};
