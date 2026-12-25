import React, { useEffect, useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Menu, Leaf } from 'lucide-react';
import AdminSidenav from '../components/AdminSidenav';

const AdminLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'premium-dark');
    document.documentElement.classList.add('dark');
    document.body.classList.add('dark');

    return () => {
      const savedTheme = localStorage.getItem('theme') === 'premium-dark' ? 'premium-dark' : 'premium-light';
      document.documentElement.setAttribute('data-theme', savedTheme);
      if (savedTheme === 'premium-dark') {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark');
      }
    };
  }, []);

  return (
    <div className="flex h-screen bg-base-100 font-sans antialiased text-base-content overflow-hidden transition-colors duration-300">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full shrink-0">
        <AdminSidenav />
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          ></div>
          <div className="relative z-10 h-full max-w-[85vw]">
            <AdminSidenav onNavigate={() => setMobileMenuOpen(false)} isMobile />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Mobile Top Bar */}
        <header className="lg:hidden flex items-center justify-between gap-2 px-4 py-3 bg-base-200 border-b border-base-300 shrink-0">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <div className="bg-primary/20 p-1.5 rounded-lg text-primary shrink-0">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-wider font-heading truncate">
              GREEN<span className="text-accent">THUMB</span>
            </span>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="btn btn-ghost btn-circle btn-sm text-base-content shrink-0"
            aria-label="Open admin menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-grow p-4 sm:p-6 lg:p-8 overflow-y-auto relative">
          <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none"></div>
          <div className="relative z-10 min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
