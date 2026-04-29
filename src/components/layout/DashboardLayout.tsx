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
  X,
  Truck,
  IndianRupee,
  FileCheck,
  BookOpen
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import toast from 'react-hot-toast';
import tradenxtLogo from '../../assets/tradenxt-logo.svg';

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const navigation = [
    { name: 'Dashboard',        href: '/dashboard',        icon: LayoutDashboard },
    { name: 'Orders',           href: '/orders',           icon: Package },
    { name: 'Purchase Orders',  href: '/purchase-orders',  icon: FileCheck },
    { name: 'Product Catalog',  href: '/product-catalog',  icon: BookOpen },
    { name: 'Shipments',        href: '/shipments',        icon: Truck },
    { name: 'Invoices',         href: '/invoices',         icon: FileText },
    { name: 'Payments',         href: '/payments',         icon: IndianRupee },
    { name: 'Performance',      href: '/performance',      icon: TrendingUp },
    { name: 'Profile',          href: '/profile',          icon: User },
  ];

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-black transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex flex-col items-center gap-1">
            <img src={tradenxtLogo} alt="TradeNXT" className="h-10 w-auto object-contain" />
            <span className="text-yellow-400 text-[10px] font-semibold uppercase tracking-widest">Vendor Portal</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  active
                    ? 'bg-yellow text-black font-medium'
                    : 'text-gray-400 hover:bg-gray-900 hover:text-white'
                }`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Info */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-yellow rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-black" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium text-sm truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-gray-400 text-xs truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-gray-400 hover:bg-gray-900 hover:text-white rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 py-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-600 hover:text-gray-900"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="flex-1 lg:flex-none">
              <h2 className="text-xl font-bold text-gray-900 lg:hidden">
                {navigation.find((item) => isActive(item.href))?.name || 'Dashboard'}
              </h2>
            </div>

            <div className="flex items-center gap-4">
              {/* Notifications */}
              <button className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-yellow rounded-full" />
              </button>

              {/* User Menu (Desktop) */}
              <div className="hidden lg:flex items-center gap-3 px-3 py-2 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-yellow rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-black" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs text-gray-600">Vendor</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>

        {/* ── FOOTER ── */}
        <footer className="bg-black border-t border-gray-800">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)' }}>
              Copyright 2025 © ProcurAI Technologies Pvt. Ltd.
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <a href="/help-support" style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', textDecoration: 'none' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#EAB308')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
              >Help &amp; Support</a>
              <a href="/privacy-policy.pdf" target="_blank" rel="noopener noreferrer" style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', textDecoration: 'none' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#EAB308')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
              >Privacy Policy</a>
              {/* LinkedIn */}
              <a href="https://www.linkedin.com/company/procur-ai-poweredbyaws/posts/?feedView=all" target="_blank" rel="noopener noreferrer"
                style={{ color: 'rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#EAB308')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
              {/* Powered by AWS */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.25)' }}>Powered by</span>
                <svg width="28" height="17" viewBox="0 0 60 36" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ opacity: 0.45 }}>
                  <path d="M16.89 13.6c0 .64.07 1.16.2 1.54.14.38.32.8.57 1.24.09.14.13.29.13.43 0 .19-.12.38-.36.57l-1.2.8c-.17.11-.34.17-.5.17-.19 0-.38-.1-.57-.29a5.9 5.9 0 0 1-.68-1.01 16.3 16.3 0 0 1-.59-1.27c-1.48 1.75-3.34 2.62-5.58 2.62-1.6 0-2.87-.46-3.8-1.37-.93-.91-1.4-2.13-1.4-3.64 0-1.61.57-2.92 1.72-3.9 1.15-.99 2.68-1.48 4.62-1.48.64 0 1.3.05 2 .15.7.1 1.41.25 2.16.43V7.6c0-1.47-.31-2.5-.92-3.08-.62-.58-1.67-.87-3.16-.87-.68 0-1.38.08-2.1.25-.72.17-1.42.38-2.1.64-.31.14-.54.22-.68.25a1.2 1.2 0 0 1-.3.04c-.26 0-.39-.19-.39-.57V3.1c0-.3.04-.52.13-.65.09-.13.26-.26.51-.38A12.8 12.8 0 0 1 7.6.9 14.5 14.5 0 0 1 10.5.5c2.3 0 3.98.52 5.06 1.57 1.07 1.05 1.61 2.64 1.61 4.78v6.75h-.28zm-7.7 2.88c.62 0 1.26-.11 1.93-.34.67-.23 1.27-.65 1.77-1.23.3-.35.52-.74.64-1.18.12-.44.2-.97.2-1.6v-.77a15.8 15.8 0 0 0-1.73-.32 14.1 14.1 0 0 0-1.77-.11c-1.26 0-2.18.25-2.8.76-.62.5-.92 1.22-.92 2.16 0 .88.22 1.54.68 1.98.45.44 1.09.65 1.99.65zm15.1 2.04c-.34 0-.57-.06-.72-.19-.15-.12-.28-.38-.4-.74L19.6 5.5c-.12-.37-.18-.62-.18-.75 0-.3.15-.46.45-.46h1.84c.35 0 .59.06.73.19.15.12.27.38.38.74l3.1 12.23 2.88-12.23c.1-.37.22-.62.37-.74.15-.13.4-.19.74-.19h1.5c.35 0 .59.06.74.19.15.12.28.38.37.74l2.91 12.38 3.2-12.38c.11-.37.24-.62.38-.74.15-.13.38-.19.73-.19h1.74c.3 0 .46.15.46.46 0 .09-.01.18-.04.28-.03.1-.07.24-.14.43l-4.5 12.1c-.12.37-.25.62-.4.74-.15.12-.38.19-.71.19h-1.62c-.35 0-.59-.06-.74-.19-.15-.13-.28-.38-.37-.75L30.5 6.6l-2.86 11.57c-.1.37-.22.62-.37.75-.15.13-.4.19-.74.19h-1.62zm24.02.5c-.98 0-1.96-.11-2.91-.34-.95-.23-1.69-.48-2.2-.76-.3-.17-.51-.36-.58-.53a1.34 1.34 0 0 1-.11-.52v-1.2c0-.38.14-.57.42-.57.11 0 .22.02.33.06.11.04.27.11.44.19.6.27 1.25.48 1.94.62.7.14 1.38.21 2.08.21 1.1 0 1.96-.19 2.56-.58.6-.38.91-.93.91-1.63 0-.48-.15-.88-.46-1.2-.3-.33-.88-.62-1.72-.9l-2.47-.77c-1.25-.39-2.17-.97-2.74-1.73a4.1 4.1 0 0 1-.86-2.52c0-.73.16-1.37.47-1.93.31-.56.73-1.05 1.26-1.44.53-.4 1.13-.7 1.83-.9.7-.21 1.44-.31 2.22-.31.39 0 .79.02 1.18.07.4.05.76.12 1.12.2.34.09.66.19.96.3.3.11.54.22.71.33.24.14.41.28.51.43.1.15.15.34.15.57v1.11c0 .38-.14.58-.41.58-.15 0-.38-.07-.69-.22a8.3 8.3 0 0 0-3.47-.72c-1 0-1.79.16-2.35.49-.56.33-.85.83-.85 1.53 0 .48.17.89.5 1.22.34.33.96.65 1.86.94l2.42.77c1.23.39 2.12.94 2.66 1.65.54.71.8 1.52.8 2.42 0 .75-.15 1.42-.45 2.01-.3.59-.72 1.11-1.26 1.53-.54.43-1.18.75-1.93.97-.78.23-1.6.34-2.48.34z" fill="rgba(255,255,255,0.6)"/>
                </svg>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
