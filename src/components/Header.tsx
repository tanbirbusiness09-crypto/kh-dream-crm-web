import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Building2,
  ChevronDown,
  Database,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sun,
  UserCog,
  Users,
} from 'lucide-react';
import { AdminTab, Language } from '../types/crm';
import { translations } from '../data/translations';
import { TransparentLogo } from './TransparentLogo';

const headerIconButton =
  'group flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/90 bg-white text-[#1b2566] shadow-[0_3px_0_rgba(120,10,18,0.28),0_6px_14px_-4px_rgba(16,23,66,0.28)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:text-[#dc1e2a] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

/* Solid / Filled ("vorat") icons for the header */
const SolidSearchIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
    <path
      fill="currentColor"
      d="M10.5 2a8.5 8.5 0 1 0 5.3 15.14l4.03 4.03a1.5 1.5 0 0 0 2.12-2.12l-4.03-4.03A8.5 8.5 0 0 0 10.5 2Z"
    />
    <circle cx="10.5" cy="10.5" r="4.2" fill="#ffffff" />
  </svg>
);

const SolidFullscreenIcon = ({ active }: { active: boolean }) =>
  active ? (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" />
      <path
        fill="#ffffff"
        d="M9 5v4H5v2h6V5H9Zm6 4V5h-2v6h6V9h-4Zm-6 6H5v2h4v4h2v-6Zm6 0v6h-2v-6h6v2h-4Z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" />
      <path
        fill="#ffffff"
        d="M7 11V7h4v2H9v2H7Zm6-4h4v4h-2V9h-2V7Zm-4 8h2v2H7v-4h2v2Zm6 0v-2h2v4h-4v-2h2Z"
      />
    </svg>
  );

const SolidGlobeIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="currentColor" />
    <path
      fill="none"
      stroke="#ffffff"
      strokeWidth="1.6"
      d="M2.8 12h18.4M12 2.5c2.6 2.7 4 6 4 9.5s-1.4 6.8-4 9.5c-2.6-2.7-4-6-4-9.5s1.4-6.8 4-9.5Z"
    />
  </svg>
);

const SolidUserIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
    <circle cx="12" cy="8" r="4.2" fill="currentColor" />
    <path
      fill="currentColor"
      d="M4.5 19.5c0-3.3 3.36-5.5 7.5-5.5s7.5 2.2 7.5 5.5v.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-.5Z"
    />
  </svg>
);

interface HeaderProps {
  lang: Language;
  onToggleLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenSearch: () => void;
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
  onOpenAdminTab,
  onOpenMobile,
  onOpenDashboard,
  onLogout,
  adminName,
  adminEmail,
}) => {
  const t = translations[lang];
  const [profileOpen, setProfileOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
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
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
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
      className="sticky top-0 z-30 flex h-[66px] shrink-0 items-center justify-between gap-2.5 border-b border-[#8e0b13]/60 px-3 text-white sm:px-4 lg:col-span-2 lg:row-start-1 lg:self-start lg:pe-7 lg:ps-[238px] dark:lg:col-span-1 dark:lg:col-start-2 dark:lg:ps-7"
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
          className={`${headerIconButton} lg:hidden`}
          aria-label="Open menu"
        >
          <Menu size={18} strokeWidth={2.4} />
        </button>

        <button
          type="button"
          onClick={onOpenDashboard}
          aria-label={t.dashboard}
          title={t.dashboard}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white shadow-[0_3px_10px_rgba(16,23,66,0.28)] outline-none transition-all hover:scale-105 hover:ring-2 hover:ring-white/50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#e61b24] lg:absolute lg:start-3 lg:top-1/2 lg:size-14 lg:-translate-y-1/2 dark:hidden"
        >
          <TransparentLogo src="./kh-logo.jpg" alt="" className="h-5 w-auto translate-y-[0.4px] lg:h-8" />
        </button>
      </div>

      {/* Right actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* White Search Pill with Solid Icon */}
        <button
          onClick={onOpenSearch}
          aria-label={lang === 'ar' ? 'بحث' : 'Search'}
          className="group flex h-9 min-w-9 items-center justify-center gap-2 rounded-xl border border-white/90 bg-white px-3 text-[13px] font-bold text-[#1b2566] shadow-[0_3px_0_rgba(120,10,18,0.28),0_6px_14px_-4px_rgba(16,23,66,0.28)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:text-[#dc1e2a] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:px-4"
        >
          <SolidSearchIcon />
          <span className="hidden md:inline">{lang === 'ar' ? 'بحث' : 'Search'}</span>
        </button>

        {/* Fullscreen Button with Solid Icon */}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className={headerIconButton}
        >
          <SolidFullscreenIcon active={isFullscreen} />
        </button>

        {/* Light / Dark Mode Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={darkMode}
          onClick={onToggleDark}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="group relative flex h-9 w-[64px] shrink-0 items-center rounded-xl border border-white/90 bg-white p-1 shadow-[0_3px_0_rgba(120,10,18,0.28),0_6px_14px_-4px_rgba(16,23,66,0.28)] transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span className="flex w-full items-center justify-between px-1">
            <Sun
              size={12}
              fill="currentColor"
              className={`transition-opacity ${darkMode ? 'text-[#1b2566]/45' : 'opacity-0'}`}
            />
            <Moon
              size={12}
              fill="currentColor"
              className={`transition-opacity ${darkMode ? 'opacity-0' : 'text-[#1b2566]/45'}`}
            />
          </span>
          <span
            className={`absolute top-1 flex size-7 items-center justify-center rounded-lg bg-[#1b2566] text-white shadow-xs transition-all duration-200 group-hover:bg-[#dc1e2a] ${
              darkMode ? 'end-1' : 'start-1'
            }`}
          >
            {darkMode ? (
              <Moon size={14} fill="currentColor" />
            ) : (
              <Sun size={14} fill="currentColor" />
            )}
          </span>
        </button>

        {/* Language Toggle Switch (EN <-> AR) */}
        <button
          type="button"
          onClick={() => onToggleLang(lang === 'en' ? 'ar' : 'en')}
          title={lang === 'en' ? 'Switch to العربية' : 'Switch to English'}
          aria-label={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
          className="group flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/90 bg-white px-2 text-[#1b2566] shadow-[0_3px_0_rgba(120,10,18,0.28),0_6px_14px_-4px_rgba(16,23,66,0.28)] transition-all duration-150 hover:-translate-y-0.5 hover:text-[#dc1e2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <SolidGlobeIcon />
          <span className="flex items-center rounded-lg bg-[#1b2566]/10 p-0.5 text-[10.5px] font-extrabold">
            <span
              className={`rounded-md px-1.5 py-0.5 transition-colors ${
                lang === 'en'
                  ? 'bg-[#1b2566] text-white group-hover:bg-[#dc1e2a]'
                  : 'text-[#1b2566]/70'
              }`}
            >
              EN
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 transition-colors ${
                lang === 'ar'
                  ? 'bg-[#1b2566] text-white group-hover:bg-[#dc1e2a]'
                  : 'text-[#1b2566]/70'
              }`}
            >
              AR
            </span>
          </span>
        </button>

        {/* Compact Profile Icon + "Admin" Trigger & Hover Dropdown */}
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
            className="group flex h-9 min-w-9 items-center justify-center gap-2 rounded-xl border border-white/90 bg-white px-2 text-[#1b2566] shadow-[0_3px_0_rgba(120,10,18,0.28),0_6px_14px_-4px_rgba(16,23,66,0.28)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-2.5"
          >
            <span className="relative flex size-6 items-center justify-center rounded-lg bg-[#1b2566]/10 text-[#1b2566] transition-colors duration-150 group-hover:bg-[#dc1e2a]/12 group-hover:text-[#dc1e2a] group-aria-expanded:text-[#dc1e2a]">
              <SolidUserIcon />
              <span className="absolute -end-0.5 -bottom-0.5 size-2 rounded-full border border-white bg-emerald-500" />
            </span>
            <span className="hidden text-[12.5px] font-bold transition-colors group-hover:text-[#dc1e2a] sm:inline">
              Admin
            </span>
            <ChevronDown
              size={13}
              className={`hidden transition-transform duration-200 group-hover:text-[#dc1e2a] sm:block ${profileOpen ? 'rotate-180 text-[#dc1e2a]' : ''}`}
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
