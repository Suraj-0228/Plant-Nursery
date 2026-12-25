import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sun, Moon, User, ShoppingCart, Leaf, Heart, LayoutDashboard, ShoppingBag, LogOut } from 'lucide-react';
import { useAuth, useCart, useModal } from '../context/contexts';
import { apiFetch } from '../utils/api';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved === 'premium-dark' ? 'premium-dark' : 'premium-light';
  });
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const { showPopup } = useModal();
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'premium-dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }
  }, [theme]);

  const fetchWishlistCount = useCallback(async () => {
    if (!user?._id || !user?.token) {
      setWishlistCount(0);
      return;
    }
    try {
      const data = await apiFetch(`/api/wishlist/${user._id}`);
      setWishlistCount(Array.isArray(data.plants) ? data.plants.length : 0);
    } catch {
      // Silently ignore background count error
    }
  }, [user]);

  useEffect(() => {
    fetchWishlistCount();
    const handleWishlistEvent = () => fetchWishlistCount();
    window.addEventListener('wishlistUpdated', handleWishlistEvent);
    return () => window.removeEventListener('wishlistUpdated', handleWishlistEvent);
  }, [fetchWishlistCount]);

  // Close menus on route change or outside click
  useEffect(() => {
    setDropdownOpen(false);
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    setTheme((prev) => (prev === 'premium-light' ? 'premium-dark' : 'premium-light'));
  };

  const isLinkActive = (path) => location.pathname === path;

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Shop Plants', path: '/category' },
    { name: 'Care Guide', path: '/guide' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  const handleLogoutClick = () => {
    setDropdownOpen(false);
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

  return (
    <header className="sticky top-0 z-50 w-full transition-all duration-300 glass-navbar">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-16 sm:h-20 items-center justify-between gap-2">
          {/* Logo Brand */}
          <div className="flex items-center min-w-0">
            <Link to="/" className="flex items-center gap-1.5 sm:gap-2 group min-w-0">
              <div className="bg-primary/10 p-1.5 sm:p-2 rounded-xl group-hover:bg-primary/20 transition-all duration-300 shrink-0">
                <Leaf className="text-primary h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-500 group-hover:rotate-12" />
              </div>
              <span className="text-lg sm:text-2xl font-bold tracking-tight text-primary font-heading truncate">
                Green<span className="text-accent">Thumb</span>
              </span>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:block">
            <ul className="flex items-center gap-8 font-medium">
              {navLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.path}
                    className={`relative text-sm tracking-wide transition-all duration-300 hover:text-primary py-2 ${
                      isLinkActive(link.path) ? 'text-primary font-semibold' : 'text-base-content/80'
                    }`}
                  >
                    {link.name}
                    {isLinkActive(link.path) && (
                      <span className="absolute bottom-0 left-0 h-[2px] w-full bg-accent rounded-full animate-fade-in"></span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Action Buttons & Profile */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            {/* Theme Toggle Button */}
            <button
              onClick={handleToggle}
              className="btn btn-ghost btn-circle w-8 h-8 sm:w-10 sm:h-10 min-h-0 p-0 text-base-content/80 hover:text-primary hover:bg-primary/10 transition-all duration-300 shrink-0"
              aria-label="Toggle Theme"
            >
              {theme === 'premium-light' ? (
                <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500 fill-indigo-100" />
              ) : (
                <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-warning fill-amber-100" />
              )}
            </button>

            {/* Wishlist Shortcut */}
            <Link
              to="/wishlist"
              className="hidden sm:inline-flex btn btn-ghost btn-circle w-9 h-9 sm:w-10 sm:h-10 min-h-0 p-0 relative text-base-content/80 hover:text-primary hover:bg-primary/10 transition-all duration-300 shrink-0"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5 text-rose-500" />
              {wishlistCount > 0 && (
                <span className="badge badge-xs bg-rose-500 text-white border-none absolute -top-0.5 -right-0.5 h-5 min-w-[20px] px-1 text-[10px] font-bold">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart Shortcut */}
            <Link
              to="/cart"
              className="btn btn-ghost btn-circle w-8 h-8 sm:w-10 sm:h-10 min-h-0 p-0 relative text-base-content/80 hover:text-primary hover:bg-primary/10 transition-all duration-300 shrink-0"
              aria-label="Shopping Bag"
            >
              <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              {cartCount > 0 && (
                <span className="badge badge-xs badge-primary border-none absolute -top-1 -right-1 sm:-top-0.5 sm:-right-0.5 h-4 min-w-[16px] sm:h-5 sm:min-w-[20px] px-1 text-[10px] font-bold">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* User Account Dropdown */}
            <div className="relative shrink-0" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="btn btn-ghost btn-circle w-8 h-8 sm:w-10 sm:h-10 min-h-0 p-0 overflow-hidden bg-primary/10 hover:bg-primary/20 text-primary border-2 border-white/20 transition-all duration-300 flex items-center justify-center"
                aria-expanded={dropdownOpen}
                aria-label="Account menu"
              >
                <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                  {user ? (
                    <img
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullname || 'User')}&background=124c36&color=fff&size=80`}
                      alt={user.fullname}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  )}
                </div>
              </button>

              {dropdownOpen && (
                <ul className="absolute right-0 mt-3 p-2 shadow-2xl menu bg-base-100 border border-base-300 rounded-2xl w-56 max-w-[calc(100vw-1.5rem)] animate-fade-in-up opaque-dropdown z-50">
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-base-300/40 mb-2">
                        <p className="text-sm font-semibold text-base-content font-heading truncate">{user.fullname}</p>
                        <p className="text-xs text-base-content/60 truncate">{user.email}</p>
                      </div>
                      {user.isAdmin && (
                        <li>
                          <Link to="/admin/dashboard" className="flex items-center gap-2 hover:bg-primary/10 hover:text-primary p-2.5 rounded-lg text-sm transition-all duration-200">
                            <LayoutDashboard className="h-4 w-4" /> Admin Console
                          </Link>
                        </li>
                      )}
                      <li>
                        <Link to="/account" className="flex items-center gap-2 hover:bg-primary/10 hover:text-primary p-2.5 rounded-lg text-sm transition-all duration-200">
                          <User className="h-4 w-4" /> My Profile
                        </Link>
                      </li>
                      <li>
                        <Link to="/orders" className="flex items-center gap-2 hover:bg-primary/10 hover:text-primary p-2.5 rounded-lg text-sm transition-all duration-200">
                          <ShoppingBag className="h-4 w-4" /> My Orders
                        </Link>
                      </li>
                    </>
                  ) : (
                    <>
                      <div className="px-4 py-2 border-b border-base-300/40 mb-2">
                        <p className="text-xs font-semibold text-base-content/60 uppercase tracking-wider">Welcome Guest</p>
                      </div>
                      <li>
                        <Link to="/login" className="flex items-center gap-2 hover:bg-primary/10 hover:text-primary p-2.5 rounded-lg text-sm transition-all duration-200 font-bold text-primary">
                          <User className="h-4 w-4" /> Sign In
                        </Link>
                      </li>
                      <li>
                        <Link to="/register" className="flex items-center gap-2 hover:bg-primary/10 hover:text-primary p-2.5 rounded-lg text-sm transition-all duration-200 font-bold">
                          <User className="h-4 w-4" /> Register
                        </Link>
                      </li>
                    </>
                  )}

                  <div className="divider my-1 opacity-40"></div>

                  <li>
                    <Link to="/wishlist" className="flex items-center justify-between hover:bg-primary/10 hover:text-primary p-2.5 rounded-lg text-sm transition-all duration-200">
                      <div className="flex items-center gap-2">
                        <Heart className="h-4 w-4 text-rose-500 animate-pulse-subtle" /> My Wishlist
                      </div>
                      {wishlistCount > 0 && (
                        <span className="badge badge-sm bg-rose-500 text-white border-none text-[10px] font-bold px-1.5">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>
                  </li>

                  <li>
                    <Link to="/cart" className="flex items-center justify-between hover:bg-primary/10 hover:text-primary p-2.5 rounded-lg text-sm transition-all duration-200">
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="h-4 w-4 text-primary animate-bounce-subtle" /> My Bag
                      </div>
                      {cartCount > 0 && (
                        <span className="badge badge-sm badge-primary border-none text-[10px] font-bold px-1.5 animate-scale-up">
                          {cartCount}
                        </span>
                      )}
                    </Link>
                  </li>

                  {user && (
                    <>
                      <div className="divider my-1 opacity-40"></div>
                      <li>
                        <button
                          onClick={handleLogoutClick}
                          className="flex items-center gap-2 text-error font-bold hover:bg-error/10 hover:text-error p-2.5 rounded-lg text-sm transition-all duration-200 w-full text-left"
                        >
                          <LogOut className="h-4 w-4" /> Logout Account
                        </button>
                      </li>
                    </>
                  )}
                </ul>
              )}
            </div>

            {/* Mobile Menu Icon */}
            <div className="flex items-center md:hidden shrink-0">
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="btn btn-ghost btn-circle w-8 h-8 sm:w-10 sm:h-10 min-h-0 p-0 text-base-content/80 hover:text-primary hover:bg-primary/10 transition-all duration-300"
                aria-expanded={isOpen}
                aria-label="Toggle navigation"
              >
                {isOpen ? <X className="h-4 w-4 sm:h-5 sm:w-5" /> : <Menu className="h-4 w-4 sm:h-5 sm:w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isOpen && (
          <div className="md:hidden pb-6 animate-fade-in-up">
            <nav className="flex flex-col gap-4 py-4 px-2 bg-base-200/50 rounded-2xl border border-base-300/40 glass-card">
              <ul className="flex flex-col gap-2">
                {navLinks.map((link) => (
                  <li key={link.name} className="w-full">
                    <Link
                      to={link.path}
                      onClick={() => setIsOpen(false)}
                      className={`block px-4 py-2.5 rounded-xl text-sm transition-all duration-300 ${
                        isLinkActive(link.path)
                          ? 'bg-primary text-white font-semibold shadow-md'
                          : 'hover:bg-primary/10 hover:text-primary text-base-content/80'
                      }`}
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
                <li className="w-full sm:hidden">
                  <Link
                    to="/wishlist"
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm transition-all duration-300 ${
                      isLinkActive('/wishlist')
                        ? 'bg-primary text-white font-semibold shadow-md'
                        : 'hover:bg-primary/10 hover:text-primary text-base-content/80'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-500" /> Wishlist
                    </span>
                    {wishlistCount > 0 && (
                      <span className="badge badge-xs bg-rose-500 text-white border-none h-5 min-w-[20px] px-1 text-[10px] font-bold">
                        {wishlistCount}
                      </span>
                    )}
                  </Link>
                </li>
              </ul>

              {!user && (
                <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-base-300/40 px-2">
                  <Link
                    className="btn btn-outline btn-primary text-sm w-full btn-premium"
                    to="/login"
                    onClick={() => setIsOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    className="btn btn-primary text-sm w-full btn-premium"
                    to="/register"
                    onClick={() => setIsOpen(false)}
                  >
                    Register
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
