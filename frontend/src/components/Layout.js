import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import {
  FileText,
  LayoutDashboard,
  Users,
  Package,
  Menu,
  X,
  LogOut,
  FileBarChart
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, testId: 'nav-dashboard' },
    { name: 'Invoices', href: '/invoices', icon: FileBarChart, testId: 'nav-invoices' },
    { name: 'Clients', href: '/clients', icon: Users, testId: 'nav-clients' },
    { name: 'Products', href: '/products', icon: Package, testId: 'nav-products' }
  ];

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-[#E2E8F0] px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <FileText className="h-6 w-6 text-[#2563EB]" />
          <span className="font-heading text-lg font-bold text-[#18181B]">Invoice</span>
        </div>
        <button
          data-testid="mobile-menu-button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors"
        >
          {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {sidebarOpen && (
        <div
          data-testid="mobile-overlay"
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        data-testid="sidebar"
        className={`fixed top-0 left-0 bottom-0 w-64 bg-white border-r border-[#E2E8F0] z-40 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <FileText className="h-8 w-8 text-[#2563EB]" />
              <div>
                <div className="font-heading text-xl font-extrabold text-[#18181B]">Invoice</div>
                <div className="text-xs text-[#64748B]">Generator</div>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {navigation.map((item) => {
              const isActive = location.pathname.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  data-testid={item.testId}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                    isActive
                      ? 'bg-[#18181B] text-white'
                      : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#18181B]'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#E2E8F0]">
            <div className="flex items-center gap-3 mb-4 px-2">
              <div className="h-10 w-10 rounded-full bg-[#2563EB]/10 flex items-center justify-center">
                <span className="font-heading text-sm font-bold text-[#2563EB]">
                  {user?.full_name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-[#18181B] truncate">{user?.full_name}</div>
                <div className="text-xs text-[#64748B] truncate">{user?.email}</div>
              </div>
            </div>
            <Button
              data-testid="logout-button"
              onClick={handleLogout}
              variant="outline"
              className="w-full justify-start h-10"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      <main className="lg:ml-64 min-h-screen">
        <div className="pt-20 lg:pt-0 p-6 lg:p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
};

export default Layout;
