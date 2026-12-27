import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../context/LanguageContext';
import { Menu, X, Globe, User, Shield, LogIn, LogOut, ChevronDown, Award, Settings } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { isPortalPath } from '../utils/portal';
import Brand from './Brand';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { t } = useTranslation();
  const { language, toggleLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navLinks = [
    { name: t('report_issue'), path: '/report' },
    { name: t('track_issue'), path: '/track' },
    { name: t('leaderboard'), path: '/leaderboard' },
    { name: t('city_map'), path: '/map' },
  ];

  const dashboardPath = user?.role === 'citizen'
    ? '/citizen-dashboard'
    : user?.role === 'department'
      ? '/dept-dashboard'
      : '/dashboard';
  const hideNameInProfile = user?.role === 'department';
  const hideAvatarInProfile = user?.role === 'department';
  const departmentInitial = (user?.department || '')
    .replace(/[^a-z]/gi, '')
    .charAt(0)
    .toUpperCase() || 'D';

  const brandRedirectPath = isAuthenticated ? dashboardPath : '/';

  // Citizens and visitors get direct links on public pages; portals have their own navigation.
  const isPortal = isPortalPath(location.pathname);
  const publicLinks = !isPortal && (!user || user.role === 'citizen')
    ? navLinks.filter((link) => link.path !== '/map')
    : [];

  const onDark = location.pathname === '/';

  return (
    <nav className={`sticky top-0 z-50 border-b ${onDark ? 'border-transparent bg-[#0a2743]' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'}`}>
      <div className={isPortal ? 'px-4 sm:px-6 lg:px-7' : 'mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10'}>
        <div className="flex h-16 items-center justify-between">
          <Link to={brandRedirectPath} className="flex items-center justify-center gap-0">
            <Brand onDark={onDark} />
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex md:items-center md:gap-6">
            {publicLinks.map((link) => (
              <Link key={link.path} to={link.path} className={`nav-link hidden text-base font-medium lg:block ${onDark ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                {link.name}
              </Link>
            ))}
            <button
              onClick={toggleLanguage}
              className={`flex min-h-10 items-center gap-1 rounded-full border px-4 text-sm font-semibold transition-colors ${onDark ? 'border-white/50 text-white hover:bg-white/10' : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900'}`}
            >
              <Globe size={14} />
              {language === 'en' ? 'हिं' : 'EN'}
            </button>

            {/* Auth Section */}
            {isAuthenticated ? (
              <div className="relative" ref={profileRef}>
                <button
                  aria-label={t('my_dashboard')}
                  aria-expanded={isProfileOpen}
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 p-1 pr-3 transition-all hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
                >
                  {hideAvatarInProfile ? (
                    <div className="h-8 w-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold shadow-sm">
                      {departmentInitial}
                    </div>
                  ) : (
                    <img
                      src={user?.avatar}
                      alt={user?.name}
                      className="h-8 w-8 rounded-full object-cover shadow-sm"
                    />
                  )}
                  <ChevronDown size={14} className={`text-slate-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {isProfileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
                    >
                      {/* User Info Header */}
                      <div className="bg-slate-50 p-4 dark:bg-slate-900/50">
                        {!hideNameInProfile && (
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name}</p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-bold capitalize ${
                            user?.role === 'citizen' ? 'bg-blue-100 text-blue-600' : 'bg-rose-100 text-rose-600'
                          }`}>
                            {user?.role}
                          </span>
                          {user?.points !== undefined && (
                            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600">
                              <Award size={10} />
                              {user.points} {t('points')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Menu Items */}
                      <div className="p-2">
                        <Link
                          to={dashboardPath}
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-3 rounded-xl p-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-blue-400"
                        >
                          <User size={18} />
                          {t('my_dashboard')}
                        </Link>
                        <Link
                          to="/settings"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex w-full items-center gap-3 rounded-xl p-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-blue-400"
                        >
                          <Settings size={18} />
                          {t('settings')}
                        </Link>
                        <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                        <button
                          onClick={() => {
                            logout();
                            setIsProfileOpen(false);
                            navigate('/');
                          }}
                          className="flex w-full items-center gap-3 rounded-xl p-3 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-50 dark:hover:bg-rose-900/20"
                        >
                          <LogOut size={18} />
                          {t('logout')}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-base font-bold text-white transition-colors hover:bg-blue-500"
              >
                <LogIn size={18} />
                {t('login')}
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden">
            <button aria-label="Menu" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className={`-mr-2 p-2 ${onDark ? 'text-white' : 'text-slate-600 dark:text-slate-400'}`}>
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-b border-slate-200 bg-white md:hidden dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="space-y-1 px-4 py-4">
              {publicLinks.map((link) => (
                <Link key={link.path} to={link.path} onClick={() => setIsOpen(false)} className="block px-3 py-3 text-lg font-medium text-slate-800 dark:text-slate-200">
                  {link.name}
                </Link>
              ))}
              <div className="flex items-center gap-4 px-3 py-2">
                <button
                  onClick={toggleLanguage}
                  className="flex items-center gap-2 text-base font-medium text-slate-600 dark:text-slate-400"
                >
                  <Globe size={18} />
                  {language === 'en' ? t('language.hindi') : t('language.english')}
                </button>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-4">
                {isAuthenticated ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900/50">
                      {hideAvatarInProfile ? (
                        <div className="h-10 w-10 rounded-full bg-blue-500 text-white flex items-center justify-center text-base font-bold shadow-sm">
                          {departmentInitial}
                        </div>
                      ) : (
                        <img
                          src={user?.avatar}
                          alt={user?.name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      )}
                      <div>
                        {!hideNameInProfile && (
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name}</p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                      </div>
                    </div>
                    <Link
                      to={dashboardPath}
                      onClick={() => setIsOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 p-4 text-sm font-bold text-white shadow-lg"
                    >
                      <User size={20} />
                      {t('my_dashboard')}
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setIsOpen(false);
                        navigate('/');
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-50 p-4 text-sm font-bold text-rose-600 dark:bg-rose-900/20"
                    >
                      <LogOut size={20} />
                      {t('logout')}
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setIsOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 p-4 text-sm font-bold text-white shadow-lg"
                  >
                    <LogIn size={20} />
                    {t('login_to_portal')}
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
