import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Building2,
  ChevronDown,
  Database,
  Languages,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
  User,
  UserCog,
  Users,
} from 'lucide-react';
import { AdminTab, Language } from '../types/crm';
import { translations } from '../data/translations';

interface HeaderProps {
  lang: Language;
  onToggleLang: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenSearch: () => void;
  onOpenAdminTab: (tab: AdminTab) => void;
  onOpenMobile: () => void;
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
  onLogout,
  adminName,
  adminEmail,
}) => {
  const t = translations[lang];
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);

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
      className="sticky top-0 z-30 flex h-[66px] items-center justify-between border-b px-4 backdrop-blur-md lg:px-7"
      style={{
        backgroundColor: 'var(--bg-header)',
        borderColor: 'var(--border-warm)',
      }}
    >
      {/* Left context */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          className="rounded-lg border p-2 hover:opacity-80 lg:hidden"
          style={{ borderColor: 'var(--border-warm)' }}
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>

        <div className="flex items-center gap-2.5 text-[14px]">
          <span className="font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {t.clientDocuments}
          </span>
          <span className="hidden text-xs opacity-40 sm:inline">|</span>
          <span className="hidden text-[13px] font-medium sm:inline" style={{ color: 'var(--text-muted)' }}>
            {t.topContext}
          </span>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-2.5 rounded-xl border px-3 py-1.5 text-[13px] transition-colors hover:border-[#1b2566]/50"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-warm)',
            color: 'var(--text-muted)',
          }}
        >
          <Search size={14} className="text-[#dc1e2a]" />
          <span className="hidden md:inline">{t.quickSearch}</span>
          <kbd
            className="hidden rounded border px-1.5 py-0.5 text-[10px] font-semibold md:inline"
            style={{ borderColor: 'var(--border-warm)' }}
          >
            Ctrl K
          </kbd>
        </button>

        <button
          onClick={onToggleDark}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:border-[#1b2566]/50"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-warm)',
            color: 'var(--text-primary)',
          }}
        >
          {darkMode ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
        </button>

        <button
          onClick={() => onToggleLang(lang === 'en' ? 'ar' : 'en')}
          title={lang === 'en' ? 'Switch to العربية' : 'Switch to English'}
          aria-label={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:border-[#dc1e2a]/60 hover:text-[#dc1e2a]"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-warm)',
            color: 'var(--text-primary)',
          }}
        >
          <Languages size={16} />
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
            className="flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition-all duration-200 hover:border-[#1b2566]/50"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: profileOpen ? '#dc1e2a' : 'var(--border-warm)',
            }}
          >
            <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#1b2566] to-[#dc1e2a] text-white">
              <User size={13} strokeWidth={2.3} />
              <span className="absolute -end-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[color:var(--bg-card)]" />
            </span>
            <span className="text-[12.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Admin
            </span>
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${profileOpen ? 'rotate-180 text-[#dc1e2a]' : ''}`}
              style={{ color: profileOpen ? undefined : 'var(--text-muted)' }}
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
