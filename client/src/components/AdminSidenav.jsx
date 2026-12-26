import React, { useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, Sprout, Users, LogOut, ChevronLeft, ChevronRight, ShoppingCart, Leaf, Percent, Mail, Tag, TrendingUp } from 'lucide-react';
import { useAuth, useModal } from '../context/contexts';

const AdminSidenav = ({ onNavigate, isMobile = false }) => {
  const { logout, user } = useAuth();
  const { showPopup } = useModal();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const collapsed = isMobile ? false : isCollapsed;

  const handleLogout = () => {
    showPopup({
      title: 'Confirm Logout',
      message: 'Are you sure you want to log out of your session?',
      type: 'confirm',
      onConfirm: () => {
        logout();
        navigate('/login');
      },
    });
  };

  const navItems = [
    { to: '/admin/dashboard', icon: <LayoutDashboard className="h-5 w-5" />, label: 'Dashboard' },
    { to: '/admin/finance', icon: <TrendingUp className="h-5 w-5" />, label: 'Profit & Costs' },
    { to: '/admin/plants', icon: <Sprout className="h-5 w-5" />, label: 'Manage Plants' },
    { to: '/admin/orders', icon: <ShoppingCart className="h-5 w-5" />, label: 'Manage Orders' },
    { to: '/admin/users', icon: <Users className="h-5 w-5" />, label: 'Manage Users' },
    { to: '/admin/coupons', icon: <Tag className="h-5 w-5" />, label: 'Promo Coupons' },
    { to: '/admin/support', icon: <Mail className="h-5 w-5" />, label: 'Inquiries & News' },
    { to: '/admin/tax', icon: <Percent className="h-5 w-5" />, label: 'GST Settings' },
  ];

  return (
    <div
      className={`flex flex-col h-full bg-base-200 border-r border-base-300 text-base-content transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`p-6 flex items-center ${
          collapsed ? 'justify-center' : 'justify-between'
        } border-b border-base-300/40`}
      >
        {!collapsed && (
          <Link to="/" onClick={onNavigate} className="flex items-center gap-2 group">
            <div className="bg-primary/20 p-2 rounded-xl text-primary">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-wider font-heading">
              GREEN<span className="text-accent">THUMB</span>
            </span>
          </Link>
        )}
        {!isMobile && (
          <button
            className="btn btn-ghost btn-circle btn-sm text-base-content/75 hover:bg-primary/10 hover:text-primary transition-colors"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label="Toggle Sidebar"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="flex-grow py-6 px-4 overflow-y-auto">
        <ul className="space-y-2 font-medium">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center p-3 rounded-xl transition-all duration-300 text-sm ${
                    isActive
                      ? 'bg-primary text-white shadow-md font-semibold'
                      : 'text-base-content/75 hover:bg-primary/10 hover:text-primary'
                  }`
                }
              >
                <div className="shrink-0">{item.icon}</div>
                {!collapsed && <span className="ml-4 tracking-wide">{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* User / Logout Section */}
      <div className="p-4 border-t border-base-300/40 space-y-4 bg-base-200/50">
        {user && !collapsed && (
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm shrink-0 border border-primary/20">
              {user.fullname?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="overflow-hidden">
              <p className="font-bold text-sm text-base-content truncate font-heading">{user.fullname}</p>
              <p className="text-xs text-base-content/65 truncate">{user.email}</p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
          aria-label="Logout"
          className={`flex items-center justify-center gap-2.5 h-11 rounded-xl font-semibold text-sm leading-none bg-error/10 text-error border border-error/25 hover:bg-error hover:text-white hover:border-error hover:shadow-lg hover:shadow-error/20 active:scale-[0.98] transition-all duration-200 cursor-pointer ${
            collapsed ? 'w-11 mx-auto p-0' : 'w-full px-4'
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
};

export default AdminSidenav;
