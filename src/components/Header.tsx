import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Building2,
  ChevronDown,
  Database,
  LogOut,
  Menu,
  Shield,
  UserCog,
  Users,
} from 'lucide-react';
import { AdminTab, Language, PageId } from '../types/crm';
import { translations } from '../data/translations';
import { TransparentLogo } from './TransparentLogo';

/* Boxless 3D Header Icon Button with attractive spring lift & glow */
const header3dIconBtn =
  'group relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-transparent text-white transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-115 active:translate-y-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

/* Sleek modern Search icon with subtle 3D shine */
const Icon3DSearch = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-5.5 shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6"
    style={{ filter: 'drop-shadow(0 2px 3px rgba(16,23,66,0.22))' }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="h3d-search-ring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#26358c" />
        <stop offset="100%" stopColor="#dc1e2a" />
      </linearGradient>
    </defs>
    <circle cx="10.5" cy="10.5" r="6.5" fill="#eff6ff" stroke="url(#h3d-search-ring)" strokeWidth="2.4" />
    <path d="M8 8.5a3.2 3.2 0 0 1 3.8-1" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M15.4 15.4 20 20" fill="none" stroke="url(#h3d-search-ring)" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

const Icon3DFullscreen = ({ active }: { active: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    className="size-6 shrink-0 transition-transform duration-200 group-hover:scale-110"
    style={{ filter: 'drop-shadow(0 3px 5px rgba(80, 5, 10, 0.5))' }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="h3d-white" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#dbeafe" />
      </linearGradient>
    </defs>
    {active ? (
      <path
        fill="url(#h3d-white)"
        d="M8 3.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1 0-3h1.5V5A1.5 1.5 0 0 1 8 3.5Zm8 0A1.5 1.5 0 0 1 17.5 5v1.5H19a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 16 3.5Zm-8 11a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-3 0v-1.5H5a1.5 1.5 0 0 1 0-3h3Zm8 0h3a1.5 1.5 0 0 1 0 3h-1.5V19a1.5 1.5 0 0 1-3 0v-3a1.5 1.5 0 0 1 1.5-1.5Z"
      />
    ) : (
      <path
        fill="url(#h3d-white)"
        d="M5 3.5h4a1.5 1.5 0 0 1 0 3H6.5V9a1.5 1.5 0 0 1-3 0V5A1.5 1.5 0 0 1 5 3.5Zm10 0h4A1.5 1.5 0 0 1 20.5 5v4a1.5 1.5 0 0 1-3 0V6.5H15a1.5 1.5 0 0 1 0-3Zm-10 17A1.5 1.5 0 0 1 3.5 19v-4a1.5 1.5 0 0 1 3 0v2.5H9a1.5 1.5 0 0 1 0 3H5Zm14 0h-4a1.5 1.5 0 0 1 0-3h2.5V15a1.5 1.5 0 0 1 3 0v4a1.5 1.5 0 0 1-1.5 1.5Z"
      />
    )}
  </svg>
);

const Icon3DTheme = ({ dark }: { dark: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    className="size-4.5 shrink-0 transition-transform duration-300 group-hover:rotate-18"
    style={{ filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45))' }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="h3d-sun" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="100%" stopColor="#f97316" />
      </linearGradient>
      <linearGradient id="h3d-moon" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#e2e8f0" />
      </linearGradient>
    </defs>
    {dark ? (
      <>
        <circle cx="12" cy="12" r="5" fill="url(#h3d-sun)" />
        <path
          stroke="#fde047"
          strokeWidth="2.2"
          strokeLinecap="round"
          d="M12 2v2.4M12 19.6V22M4.93 4.93l1.7 1.7M17.37 17.37l1.7 1.7M2 12h2.4M19.6 12H22M4.93 19.07l1.7-1.7M17.37 6.63l1.7-1.7"
        />
      </>
    ) : (
      <path
        fill="url(#h3d-moon)"
        d="M20.6 14.3A8.8 8.8 0 0 1 9.7 3.4a.8.8 0 0 0-.96-.97A9.5 9.5 0 1 0 21.57 15.26a.8.8 0 0 0-.97-.96Z"
      />
    )}
  </svg>
);

const Icon3DGlobe = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-6 shrink-0 transition-transform duration-300 group-hover:rotate-12"
    style={{ filter: 'drop-shadow(0 3px 5px rgba(80, 5, 10, 0.5))' }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="h3d-globe" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#cbd5e1" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="9.5" fill="url(#h3d-globe)" />
    <path
      fill="none"
      stroke="#b91c1c"
      strokeWidth="1.5"
      d="M2.9 12h18.2M12 2.5c2.6 2.7 4 6 4 9.5s-1.4 6.8-4 9.5c-2.6-2.7-4-6-4-9.5s1.4-6.8 4-9.5Z"
    />
  </svg>
);

const Icon3DBell = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-6 shrink-0 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110"
    style={{ filter: 'drop-shadow(0 3px 5px rgba(80, 5, 10, 0.5))' }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="h3d-bell" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#dbeafe" />
      </linearGradient>
    </defs>
    <path
      fill="url(#h3d-bell)"
      d="M12 2.5a1.5 1.5 0 0 0-1.5 1.5v.35A6.5 6.5 0 0 0 5.5 10.7v4.05L3.8 17.1a.9.9 0 0 0 .74 1.4h14.92a.9.9 0 0 0 .74-1.4l-1.7-2.35V10.7a6.5 6.5 0 0 0-5-6.35V4A1.5 1.5 0 0 0 12 2.5Z"
    />
    <path
      fill="#fde047"
      d="M9.6 19.5a2.5 2.5 0 0 0 4.8 0H9.6Z"
    />
  </svg>
);

const Icon3DUser = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-6 shrink-0 transition-transform duration-200 group-hover:scale-110"
    style={{ filter: 'drop-shadow(0 3px 5px rgba(80, 5, 10, 0.5))' }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="h3d-user" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#dbeafe" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="7.8" r="4.2" fill="url(#h3d-user)" />
    <path
      fill="url(#h3d-user)"
      d="M4.5 19.3c0-3.3 3.36-5.5 7.5-5.5s7.5 2.2 7.5 5.5v.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-.5Z"
    />
  </svg>
);

export interface HeaderNotificationItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  tone: 'red' | 'amber' | 'navy';
  target: PageId;
  clientId?: string;
}

interface HeaderProps {
  lang: Language;
  onToggleLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenSearch: () => void;
  notifications?: HeaderNotificationItem[];
  onNavigate?: (page: PageId) => void;
  onOpenClient?: (clientId: string) => void;
  onOpenAdminTab: (tab: AdminTab) => void;
  onOpenMobile: () => void;
  onOpenDashboard: () => void;
  onLogout: () => void;
  adminName: string;
  adminEmail: string;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onToggleLang,
  darkMode,
  onToggleDark,
  onOpenSearch,
  notifications = [],
  onNavigate,
  onOpenClient,
  onOpenAdminTab,
  onOpenMobile,
  onOpenDashboard,
  onLogout,
  adminName,
  adminEmail,
}) => {
  const t = translations[lang];
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  };

  const openProfile = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setProfileOpen(true);
  };

  const scheduleCloseProfile = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setProfileOpen(false), 140);
  };

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  const goTab = (tab: AdminTab) => {
    onOpenAdminTab(tab);
    setProfileOpen(false);
  };

  const adminMenuItems: { tab: AdminTab; label: string; icon: React.ReactNode }[] = [
    { tab: 'profile', label: 'My Profile', icon: <UserCog size={14} className="shrink-0 text-[#1b2566] dark:text-blue-300" /> },
    { tab: 'company', label: 'Company Settings', icon: <Building2 size={14} className="shrink-0 text-[#1b2566] dark:text-blue-300" /> },
    { tab: 'staff', label: 'Staff & Roles', icon: <Users size={14} className="shrink-0 text-[#1b2566] dark:text-blue-300" /> },
    { tab: 'security', label: 'Security & 2FA', icon: <Shield size={14} className="shrink-0 text-[#dc1e2a]" /> },
    { tab: 'audit', label: 'Audit Logs', icon: <Activity size={14} className="shrink-0 text-[#1b2566] dark:text-blue-300" /> },
    { tab: 'backup', label: 'Backup & Restore', icon: <Database size={14} className="shrink-0 text-[#1b2566] dark:text-blue-300" /> },
  ];

  return (
    <header
      className="sticky top-0 z-30 flex h-[66px] shrink-0 items-center justify-between gap-2.5 border-b border-[#8e0b13]/60 px-3 text-white sm:px-4 lg:col-span-2 lg:row-start-1 lg:self-start lg:pe-7 lg:ps-[238px]"
      style={{
        backgroundImage:
          'radial-gradient(420px 120px at 78% 0%, rgba(255, 130, 138, 0.32), transparent 70%), linear-gradient(180deg, #ff3a47 0%, #e11923 48%, #a60d16 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(255, 255, 255, 0.4), inset 0 -2px 0 rgba(90, 5, 10, 0.42), 0 8px 24px -8px rgba(166, 13, 22, 0.55)',
      }}
    >
      {/* Left context */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          onClick={onOpenMobile}
          className={`${header3dIconBtn} lg:hidden`}
          aria-label="Open menu"
        >
          <Menu size={22} strokeWidth={2.4} />
        </button>

        <button
          type="button"
          onClick={onOpenDashboard}
          aria-label={t.dashboard}
          title={t.dashboard}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white shadow-[0_3px_10px_rgba(16,23,66,0.28)] outline-none transition-all hover:scale-105 hover:ring-2 hover:ring-white/50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#e61b24] lg:absolute lg:start-3 lg:top-1/2 lg:size-14 lg:-translate-y-1/2"
        >
          <TransparentLogo src="./kh-logo.jpg" alt="" className="h-5 w-auto translate-y-[0.4px] lg:h-8" />
        </button>
      </div>

      {/* Right actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* Crisp White Search Pill (icon nudged left) */}
        <button
          onClick={onOpenSearch}
          aria-label={lang === 'ar' ? 'بحث' : 'Search'}
          className="group flex h-9 min-w-9 items-center justify-start gap-2.5 rounded-full border border-white/90 bg-white ps-2.5 pe-4 text-[13px] font-bold text-[#1b2566] shadow-[0_3px_0_rgba(120,10,18,0.28),0_6px_14px_-4px_rgba(16,23,66,0.28)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:scale-105 hover:text-[#dc1e2a] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Icon3DSearch />
          <span className="hidden md:inline">{lang === 'ar' ? 'بحث' : 'Search'}</span>
        </button>

        {/* Boxless 3D Fullscreen Icon */}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className={header3dIconBtn}
        >
          <Icon3DFullscreen active={isFullscreen} />
        </button>

        {/* Dark Translucent Toggle Box with Boxless White Moon / 3D Sun Icon */}
        <button
          type="button"
          role="switch"
          aria-checked={darkMode}
          onClick={onToggleDark}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="group relative flex h-8 w-14 shrink-0 items-center rounded-full bg-black/25 p-1 shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)] ring-1 ring-white/35 transition-all duration-200 hover:ring-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span
            className={`flex size-6 items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 ${
              darkMode ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-0'
            }`}
          >
            <Icon3DTheme dark={darkMode} />
          </span>
        </button>

        {/* Boxless 3D Notification Bell + Dropdown */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            title={lang === 'ar' ? 'الإشعارات' : 'Notifications'}
            aria-label={lang === 'ar' ? 'الإشعارات' : 'Notifications'}
            aria-expanded={notifOpen}
            aria-haspopup="menu"
            className={header3dIconBtn}
          >
            <Icon3DBell />
            {notifications.length > 0 && (
              <span className="absolute -end-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#1b2566] px-1 text-[9.5px] font-extrabold leading-none text-white shadow-sm ring-1 ring-white/85">
                {notifications.length}
              </span>
            )}
          </button>

          <div
            role="menu"
            aria-hidden={!notifOpen}
            className={`absolute end-0 top-full z-60 mt-1.5 w-80 max-w-[calc(100vw-2rem)] origin-top-right rtl:origin-top-left rounded-xl border p-2 shadow-xl transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              notifOpen
                ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                : 'pointer-events-none -translate-y-1.5 scale-95 opacity-0'
            }`}
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-warm)',
            }}
          >
            <div className="flex items-center justify-between border-b px-2 py-1.5" style={{ borderColor: 'var(--border-warm)' }}>
              <span className="text-[12px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {lang === 'ar' ? 'الإشعارات' : 'Notifications'}
              </span>
              <span className="rounded-full bg-[#dc1e2a]/12 px-2 py-0.5 text-[10.5px] font-bold text-[#dc1e2a]">
                {notifications.length}
              </span>
            </div>

            {notifications.length === 0 ? (
              <div className="py-6 text-center text-[12px]" style={{ color: 'var(--text-muted)' }}>
                {lang === 'ar' ? 'لا توجد إشعارات جديدة' : 'No new notifications'}
              </div>
            ) : (
              <div className="mt-1.5 max-h-72 space-y-1 overflow-y-auto">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    role="menuitem"
                    onClick={() => {
                      if (item.clientId && onOpenClient) onOpenClient(item.clientId);
                      else onNavigate?.(item.target);
                      setNotifOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-bold" style={{ color: 'var(--text-primary)' }}>
                        {item.title}
                      </div>
                      <div className="truncate text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                        {item.subtitle}
                      </div>
                    </div>
                    {item.badge && (
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                          item.tone === 'red'
                            ? 'bg-[#dc1e2a]/12 text-[#dc1e2a]'
                            : item.tone === 'amber'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : 'bg-[#1b2566]/10 text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Boxless 3D Language Toggle Icon + Tiny Active Pill */}
        <button
          type="button"
          onClick={() => onToggleLang(lang === 'en' ? 'ar' : 'en')}
          title={lang === 'en' ? 'Switch to العربية' : 'Switch to English'}
          aria-label={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
          className={header3dIconBtn}
        >
          <Icon3DGlobe />
          <span className="absolute -end-0.5 -bottom-0.5 rounded-md bg-[#1b2566] px-1 py-[1px] text-[9px] font-extrabold leading-none text-white shadow-sm ring-1 ring-white/80">
            {lang === 'en' ? 'EN' : 'AR'}
          </span>
        </button>

        {/* Boxless 3D Profile Icon + "Admin" Trigger & Hover Dropdown */}
        <div
          ref={menuRef}
          className="relative"
          onMouseEnter={openProfile}
          onMouseLeave={scheduleCloseProfile}
        >
          <button
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            aria-label="Admin menu"
            className="group flex h-10 items-center gap-1.5 rounded-xl bg-transparent px-1.5 text-white transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="relative flex items-center justify-center">
              <Icon3DUser />
              <span className="absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-[#c81622] bg-emerald-400 shadow-xs" />
            </span>
            <span className="hidden text-[13px] font-extrabold tracking-tight drop-shadow-xs sm:inline">
              Admin
            </span>
            <ChevronDown
              size={14}
              strokeWidth={2.5}
              className={`hidden transition-transform duration-200 sm:block ${profileOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <div
            role="menu"
            aria-hidden={!profileOpen}
            className={`absolute end-0 top-full z-60 mt-1.5 w-52 origin-top-right rtl:origin-top-left rounded-xl border p-1.5 shadow-xl transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              profileOpen
                ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                : 'pointer-events-none -translate-y-1.5 scale-95 opacity-0'
            }`}
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-warm)',
            }}
          >
            {/* Admin Name & Email inside dropdown */}
            <div
              className="mb-1 border-b px-2.5 py-1.5"
              style={{ borderColor: 'var(--border-warm)' }}
            >
              <div className="truncate text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
                {adminName}
              </div>
              <div className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {adminEmail}
              </div>
            </div>

            {/* Standard CRM Admin Options */}
            <div className="space-y-0.5 text-[12.5px] font-semibold">
              {adminMenuItems.map((item) => (
                <button
                  key={item.tab}
                  role="menuitem"
                  onClick={() => goTab(item.tab)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start transition-all duration-150 hover:translate-x-0.5 rtl:hover:-translate-x-0.5 hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="my-1 border-t" style={{ borderColor: 'var(--border-warm)' }} />

            <button
              role="menuitem"
              onClick={() => {
                setProfileOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] font-semibold text-[#dc1e2a] transition-all duration-150 hover:translate-x-0.5 rtl:hover:-translate-x-0.5 hover:bg-[#dc1e2a]/10"
            >
              <LogOut size={14} className="shrink-0" />
              <span>{t.logout}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
