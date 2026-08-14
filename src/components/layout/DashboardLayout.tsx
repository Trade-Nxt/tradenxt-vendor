import type { ReactNode } from 'react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Package,
  LayoutDashboard,
  FileText,
  TrendingUp,
  User,
  Bell,
  LogOut,
  Menu,
  ChevronsLeft,
  Truck,
  IndianRupee,
  Wallet,
  History,
  FileCheck,
  BookOpen,
  CreditCard
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import tradenxtLogo from '../../assets/tradenxt-logo-white.svg';
import awsLogo from '../../assets/aws-logo.webp';

interface DashboardLayoutProps {
  children: ReactNode;
}

const SIDEBAR_BG    = 'linear-gradient(180deg, hsl(230,50%,8%) 0%, hsl(255,55%,12%) 60%, hsl(267,55%,15%) 100%)';
const TOPBAR_BG     = 'linear-gradient(135deg, hsl(220,45%,10%) 0%, hsl(255,50%,12%) 60%, hsl(267,55%,16%) 100%)';
const ACTIVE_BG     = 'rgba(134,59,255,0.18)';
const ACTIVE_BORDER = '#863bff';
const ACTIVE_TEXT   = '#c4a0ff';
const HOVER_BG      = 'rgba(255,255,255,0.06)';
const AVATAR_GRAD   = 'linear-gradient(135deg, #863bff, #47bfff)';

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location   = useLocation();
  const navigate   = useNavigate();
  const { user, logout } = useAuthStore();

  const navigation = [
    { name: 'Dashboard',       href: '/dashboard',       icon: LayoutDashboard },
    { name: 'Orders',          href: '/orders',          icon: Package },
    { name: 'Purchase Orders', href: '/purchase-orders', icon: FileCheck },
    { name: 'Product Catalog', href: '/product-catalog', icon: BookOpen },
    { name: 'Shipments',       href: '/shipments',       icon: Truck },
    { name: 'Invoices',        href: '/invoices',        icon: FileText },
    { name: 'Payments',        href: '/payments',        icon: IndianRupee },
    { name: 'Wallet',           href: '/wallet',          icon: Wallet },
    { name: 'Transactions',     href: '/transactions',    icon: History },
    { name: 'Your Rate Cards', href: '/rate-cards',      icon: CreditCard },
    { name: 'Performance',     href: '/performance',     icon: TrendingUp },
    { name: 'Profile',         href: '/profile',         icon: User },
  ];

  const LOGIN_URL = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175';
  const handleLogout = () => { logout(); window.location.href = LOGIN_URL; };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`;
  const userAvatar = user?.profileImage || null;

  return (
    <div className="min-h-screen flex" style={{ background: '#f4f4f8' }}>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[250px] flex flex-col transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: SIDEBAR_BG, borderRight: '1px solid rgba(134,59,255,0.15)' }}
      >
        {/* Logo area */}
        <div className="flex items-center p-4 relative" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <button onClick={() => setSidebarOpen(false)} className="absolute left-3 p-1.5 rounded-lg transition-all" style={{ color: 'rgba(255,255,255,0.4)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.9)'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.4)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
          >
            <ChevronsLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 flex flex-col items-center gap-0.5">
            <img src={tradenxtLogo} alt="TradeNXT ™" className="h-8 w-auto object-contain" />
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', color: 'rgba(196,160,255,0.7)', textTransform: 'uppercase' }}>
              Vendor Portal
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-2.5 space-y-0.5 mt-1 flex-1 overflow-y-auto">
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 12px', borderRadius: 8,
                  fontSize: 13, fontWeight: active ? 600 : 400,
                  color: active ? ACTIVE_TEXT : 'rgba(255,255,255,0.82)',
                  background: active ? ACTIVE_BG : 'transparent',
                  borderLeft: active ? `2px solid ${ACTIVE_BORDER}` : '2px solid transparent',
                  transition: 'all 0.15s',
                  textDecoration: 'none',
                }}
                onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = HOVER_BG; }}
                onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
              >
                <item.icon style={{ width: 15, height: 15, flexShrink: 0, color: active ? '#a066ff' : 'rgba(255,255,255,0.55)' }} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div className="p-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden"
              style={{ background: userAvatar ? 'transparent' : AVATAR_GRAD, fontSize: 11, fontWeight: 700, color: '#fff' }}>
              {userAvatar ? (
                <img src={userAvatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                initials || <User style={{ width: 14, height: 14 }} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.firstName} {user?.lastName}
              </p>
              <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all"
            style={{ color: 'rgba(255,255,255,0.35)', fontSize: 12 }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,80,80,0.1)'; (e.currentTarget as HTMLElement).style.color = '#f87171'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; }}
          >
            <LogOut style={{ width: 13, height: 13 }} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content — shifts right when sidebar is open */}
      <div className={`flex-1 min-h-screen flex flex-col transition-all duration-300 ease-in-out ${sidebarOpen ? 'ml-[250px]' : 'ml-0'}`}>

        {/* Top Bar */}
        <header className="sticky top-0 z-30" style={{ background: TOPBAR_BG, borderBottom: '1px solid rgba(134,59,255,0.15)' }}>
          <div className="flex items-center justify-between px-4 py-2.5">

            {/* Hamburger */}
            <button onClick={() => setSidebarOpen(true)} style={{ color: 'rgba(255,255,255,0.6)' }}>
              <Menu className="w-5 h-5" />
            </button>

            {/* Right actions */}
            <div className="flex items-center gap-3">

              {/* Vendor logo */}
              {user?.logoUrl && (
                <img
                  src={user.logoUrl}
                  alt={user.firstName}
                  style={{ height: 32, width: 'auto', maxWidth: 120, objectFit: 'contain' }}
                />
              )}

              {/* Notification bell */}
              <button
                onClick={() => navigate('/notifications')}
                className="relative p-1.5 rounded-lg transition-all"
                style={{ color: 'rgba(255,255,255,0.45)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.9)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.45)'; }}
              >
                <Bell style={{ width: 16, height: 16 }} />
              </button>

              {/* Divider */}
              <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.12)' }} />

              {/* User chip */}
              <div className="hidden sm:flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg"
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(134,59,255,0.2)' }}>
                <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden"
                  style={{ background: userAvatar ? 'transparent' : AVATAR_GRAD, fontSize: 10, fontWeight: 700, color: '#fff' }}>
                  {userAvatar ? (
                    <img src={userAvatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    initials || <User style={{ width: 12, height: 12 }} />
                  )}
                </div>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.85)', lineHeight: 1.2 }}>
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p style={{ fontSize: 10, color: 'rgba(196,160,255,0.6)', lineHeight: 1.2 }}>Vendor</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-3 lg:p-6 flex-1">
          {children}
        </main>

        {/* Footer */}
        <footer style={{ background: 'hsl(230,50%,7%)', borderTop: '1px solid rgba(134,59,255,0.15)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>
              Copyright 2025 © ProcurAI Technologies Pvt. Ltd.
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <a href="/help-support"
                style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)', textDecoration: 'none', transition: 'color 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#a066ff')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.28)')}
              >Help &amp; Support</a>
              <a href="/privacy-policy.pdf" target="_blank" rel="noopener noreferrer"
                style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)', textDecoration: 'none', transition: 'color 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#a066ff')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.28)')}
              >Privacy Policy</a>
              <a href="https://www.linkedin.com/company/procur-ai-poweredbyaws/posts/?feedView=all" target="_blank" rel="noopener noreferrer"
                style={{ color: 'rgba(255,255,255,0.28)', display: 'flex', alignItems: 'center', transition: 'color 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#a066ff')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.28)')}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.18)' }}>Powered by</span>
                <img src={awsLogo} alt="AWS" style={{ height: 14, width: 'auto', objectFit: 'contain', opacity: 0.45 }} />
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
