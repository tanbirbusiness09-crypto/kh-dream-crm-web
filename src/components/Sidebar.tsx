import React from 'react';
import {
  Briefcase,
  CheckSquare,
  ClipboardList,
  FilePlus2,
  FileSignature,
  FileSpreadsheet,
  LayoutDashboard,
  ListOrdered,
  Settings2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Language, PageId } from '../types/crm';
import { translations } from '../data/translations';
import { TransparentLogo } from './TransparentLogo';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onNewInvoice: () => void;
  clientCount: number;
  overdueCount: number;
  lang: Language;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

type Tone = [light: string, base: string, dark: string];

interface NavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  tone: Tone;
  noFill?: boolean;
  page?: PageId;
  action?: () => void;
  badge?: number;
  activeOn: PageId[];
}

/** Curated jewel-tone 3D palette harmonizing with KH Dream's Navy & Crimson brand: [highlight, body, shadow]. */
const TONES: Record<string, Tone> = {
  dashboard: ['#ff5c6a', '#dc1e2a', '#8c0d17'],
  client: ['#5ca4ff', '#1d4ed8', '#112c85'],
  clientTask: ['#38e2d1', '#0d9488', '#085650'],
  agreement: ['#a78bfa', '#6d28d9', '#3f1387'],
  quotation: ['#fbbf24', '#d97706', '#8a4303'],
  invoice: ['#fb7185', '#e11d48', '#8c0d2c'],
  invoiceList: ['#38bdf8', '#0284c7', '#074e7a'],
  manageService: ['#818cf8', '#4338ca', '#261e7a'],
  saudi: ['#34d399', '#059669', '#05543b'],
  khedma: ['#60a5fa', '#1e3a8a', '#101f54'],
  employeeTask: ['#22d3ee', '#0891b2', '#065369'],
  marketing: ['#f472b6', '#db2777', '#871147'],
  consulting: ['#c084fc', '#9333ea', '#561594'],
  development: ['#f59e0b', '#b45309', '#6e2e03'],
};

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  onNewInvoice,
  clientCount,
  overdueCount,
  lang,
  mobileOpen,
  onCloseMobile,
}) => {
  const t = translations[lang];
  const iconSize = 20;
  const strokeWidth = 2.2;

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: t.groupClientOps,
      items: [
        {
          key: 'dashboard',
          label: t.dashboard,
          icon: <LayoutDashboard size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.dashboard,
          page: 'dashboard',
          activeOn: ['dashboard'],
        },
        {
          key: 'client',
          label: t.navClient,
          icon: <Users size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.client,
          page: 'client-list',
          badge: clientCount,
          activeOn: ['client-list', 'client-dossier'],
        },
        {
          key: 'client-task',
          label: t.navClientTask,
          icon: <CheckSquare size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.clientTask,
          page: 'client-tasks',
          activeOn: ['client-tasks'],
        },
        {
          key: 'agreement',
          label: t.navAgreement,
          icon: <FileSignature size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.agreement,
          page: 'agreements',
          activeOn: ['agreements'],
        },
        {
          key: 'quotation',
          label: t.navQuotation,
          icon: <FileSpreadsheet size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.quotation,
          page: 'quotations',
          activeOn: ['quotations'],
        },
      ],
    },
    {
      title: t.groupBilling,
      items: [
        {
          key: 'invoice',
          label: t.navInvoice,
          icon: <FilePlus2 size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.invoice,
          action: onNewInvoice,
          activeOn: [],
        },
        {
          key: 'invoice-list',
          label: t.navInvoiceList,
          icon: <ListOrdered size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.invoiceList,
          noFill: true,
          page: 'invoices',
          badge: overdueCount,
          activeOn: ['invoices'],
        },
        {
          key: 'manage-service',
          label: t.navManageService,
          icon: <Settings2 size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.manageService,
          page: 'manage-services',
          activeOn: ['manage-services'],
        },
      ],
    },
    {
      title: t.groupCompliance,
      items: [
        {
          key: 'saudi',
          label: t.navSaudiAdd,
          icon: <UserPlus size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.saudi,
          page: 'saudization',
          activeOn: ['saudization'],
        },
        {
          key: 'khedma',
          label: t.navKhedma,
          icon: <Briefcase size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.khedma,
          page: 'khedma',
          activeOn: ['khedma'],
        },
      ],
    },
    {
      title: t.groupTeam,
      items: [
        {
          key: 'employee-task',
          label: t.navEmployeeTask,
          icon: <ClipboardList size={iconSize} strokeWidth={strokeWidth} />,
          tone: TONES.employeeTask,
          page: 'employee-tasks',
          activeOn: ['employee-tasks'],
        },
      ],
    },
  ];

  const renderButton = (item: NavItem) => {
    const isActive = item.activeOn.includes(activePage);
    const iconEl = item.icon as React.ReactElement<Record<string, unknown>>;
    return (
      <button
        key={item.key}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => {
          if (item.action) item.action();
          if (item.page) onNavigate(item.page);
          onCloseMobile();
        }}
        className={`nav-item-btn relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-blue-200 dark:focus-visible:ring-[#dc1e2a]/50 ${
          isActive ? 'nav-item-active' : ''
        }`}
      >
        <span
          className="nav-icon-box rounded-lg text-white transition-all duration-200"
          style={{
            background: isActive
              ? 'linear-gradient(145deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.12) 100%)'
              : `linear-gradient(145deg, ${item.tone[0]} 0%, ${item.tone[1]} 55%, ${item.tone[2]} 100%)`,
            boxShadow: isActive
              ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 8px rgba(0,0,0,0.25)'
              : 'inset 0 1px 0 rgba(255,255,255,0.4), 0 4px 10px -2px rgba(5,10,35,0.55)',
          }}
        >
          {React.cloneElement(iconEl, {
            size: 15,
            strokeWidth: 2.2,
            stroke: '#ffffff',
            fill: 'none',
          })}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
          {item.label}
        </span>
        {item.badge !== undefined && item.badge > 0 && (
          <span
            className={`z-10 flex h-[20px] min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold shadow-xs ${
              isActive
                ? 'bg-white text-[#1b2566]'
                : item.key === 'invoice-list'
                ? 'bg-[#dc1e2a] text-white'
                : 'bg-white/15 text-white dark:bg-white/20'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-x-0 top-[66px] bottom-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden dark:top-0"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`sidebar-surface brand-pattern fixed start-0 top-[66px] bottom-0 z-50 flex w-[210px] flex-col items-stretch transition-transform duration-200 max-lg:shadow-2xl lg:sticky lg:col-start-1 lg:row-start-2 lg:bottom-auto lg:h-[calc(100dvh-66px)] lg:self-start lg:translate-x-0 rtl:lg:translate-x-0 dark:top-0 dark:lg:row-span-2 dark:lg:row-start-1 dark:lg:h-screen ${mobileOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
          }`}
      >
        <div className="relative shrink-0 px-3 py-2 lg:hidden dark:pt-5 dark:pb-3 dark:lg:block">
          <div className="flex w-full items-center justify-between">
            <button
              onClick={() => {
                onNavigate('dashboard');
                onCloseMobile();
              }}
              title={t.dashboard}
              aria-label={t.dashboard}
              className="hidden items-center justify-center rounded-xl px-2 py-1 outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#dc1e2a]/60 dark:flex"
            >
              <TransparentLogo
                src="./kh-logo.jpg"
                alt="KH Dream"
                className="h-11 w-auto shrink-0"
              />
            </button>
            <button
              onClick={onCloseMobile}
              className="ms-auto rounded-lg p-1 text-blue-100 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-200 lg:hidden dark:text-[color:var(--text-muted)] dark:hover:text-[color:var(--text-muted)]"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col items-stretch overflow-y-auto overflow-x-hidden px-3 pt-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:pt-6">
          <nav className="flex w-full flex-col items-stretch" aria-label="Main navigation">
            <div className="flex min-w-0 flex-col gap-1.5">
              {groups.map((group, index) => (
                <div key={group.title} className={`flex flex-col gap-1.5 ${index > 0 ? 'mt-2.5' : ''}`}>
                  {group.items.map(renderButton)}
                </div>
              ))}
            </div>
          </nav>
        </div>

        {/* Footer status */}
        <div className="flex items-center justify-center gap-2 border-t border-white/10 py-3.5 dark:border-t-0">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span className="text-[12px] font-semibold text-blue-100 dark:text-[color:var(--text-primary)]">{t.riyadhOffice}</span>
        </div>
      </aside>
    </>
  );
};
