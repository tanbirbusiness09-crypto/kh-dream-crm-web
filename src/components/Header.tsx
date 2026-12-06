import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Building2,
  ChevronDown,
  Database,
  Globe2,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  MoonStar,
  Search,
  Shield,
  SunMedium,
  UserCog,
  UserRound,
  Users,
} from 'lucide-react';
import { AdminTab, Language } from '../types/crm';
import { translations } from '../data/translations';
import { TransparentLogo } from './TransparentLogo';

const headerIconButton = 'flex size-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xs transition-all duration-150 hover:scale-105 hover:bg-white hover:text-[#dc1e2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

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
      className="sticky top-0 z-30 flex h-[66px] shrink-0 items-center justify-between gap-2.5 border-b border-white/10 bg-[#e61b24] px-3 text-white shadow-sm sm:px-4 lg:col-span-2 lg:row-start-1 lg:self-start lg:pe-7 lg:ps-[238px] dark:lg:col-span-1 dark:lg:col-start-2 dark:lg:ps-7"
      style={{ backgroundImage: 'linear-gradient(180deg, rgba(255, 255, 255, 0.12), transparent 28%)' }}
    >
      {/* Left context */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          onClick={onOpenMobile}
          className={`${headerIconButton} lg:hidden`}
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>

        <button
          type="button"
          onClick={onOpenDashboard}
          aria-label={t.dashboard}
          title={t.dashboard}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white outline-none transition-shadow hover:ring-2 hover:ring-white/40 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#e61b24] lg:absolute lg:start-3 lg:top-1/2 lg:size-14 lg:-translate-y-1/2 dark:hidden"
        >
          <TransparentLogo src="./kh-logo.jpg" alt="" className="h-5 w-auto translate-y-[0.4px] lg:h-8" />
        </button>

        <div className={`flex min-w-0 items-center gap-2.5 text-[13px] sm:text-[14px]${darkMode ? '' : ' max-[359px]:sr-only'}`}>
          <span className="font-bold leading-tight tracking-tight">
            {t.clientDocuments}
          </span>
          <span aria-hidden="true" className="hidden text-xs opacity-40 xl:inline">|</span>
          <span className="hidden text-[13px] font-medium xl:inline">
            {t.topContext}
          </span>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <button
          onClick={onOpenSearch}
          aria-label={lang === 'ar' ? 'بحث' : 'Search'}
          className="flex h-9 min-w-9 items-center justify-center gap-2 rounded-full border border-white/80 bg-white px-3 text-[13px] font-semibold text-[#1b2566] shadow-xs transition-all duration-150 hover:bg-slate-50 hover:ring-2 hover:ring-white/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:px-4"
        >
          <Search size={15} className="shrink-0 text-[#dc1e2a]" />
          <span className="hidden md:inline">{lang === 'ar' ? 'بحث' : 'Search'}</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className={headerIconButton}
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>

        <button
          onClick={onToggleDark}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className={headerIconButton}
        >
          {darkMode ? <SunMedium size={17} /> : <MoonStar size={16} />}
        </button>

        <button
          onClick={() => onToggleLang(lang === 'en' ? 'ar' : 'en')}
          title={lang === 'en' ? 'Switch to العربية' : 'Switch to English'}
          aria-label={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
          className={headerIconButton}
        >
          <Globe2 size={16} />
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
            className="group flex h-9 min-w-9 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/15 px-1.5 text-white backdrop-blur-xs transition-all duration-150 hover:bg-white hover:text-[#1b2566] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-expanded:bg-white aria-expanded:text-[#1b2566] sm:px-2.5"
          >
            <span className="relative flex size-6 items-center justify-center rounded-full bg-white text-[#dc1e2a] shadow-xs ring-1 ring-white/40 transition-colors group-hover:bg-[#1b2566] group-hover:text-white group-aria-expanded:bg-[#1b2566] group-aria-expanded:text-white">
              <UserRound size={13} strokeWidth={2.3} />
              <span className="absolute -end-0.5 -bottom-0.5 size-2 rounded-full border border-white bg-emerald-400" />
            </span>
            <span className="hidden text-[12.5px] font-bold sm:inline">
              Admin
            </span>
            <ChevronDown
              size={13}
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
