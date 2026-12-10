import { Component, ErrorInfo, lazy, ReactNode, useEffect, useRef, useState } from 'react';
import { Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { computeInvoiceStatus, daysUntil } from './utils/crmHelpers';
import { AuthSessionUser, AuthView } from './components/AuthView';
import { ClientEditorModal } from './components/ClientEditorModal';
import { ClientImportModal } from './components/ClientImportModal';
import {
  loadCollectionFromPostgres,
  resolveWorkspaceContext,
  syncCollectionToPostgres,
  syncWorkspaceMember,
  WorkspaceContext,
} from './lib/crmDb';
import { canAccessPage } from './lib/permissions';
import { setWorkspaceOwnerId } from './lib/fileStorage';
import { setPortalSecret } from './lib/portalSecrets';
import { isSupabaseConfigured, openedFromPasswordRecovery, supabase } from './lib/supabase';
import { InvoicePrintModal } from './components/InvoicePrintModal';
import { NewInvoiceView } from './components/NewInvoiceView';
import { AddEmployeeModal, NewStaffPayload } from './components/AddEmployeeModal';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { QuickSearchModal } from './components/QuickSearchModal';
import { TransparentLogo } from './components/TransparentLogo';
import { WorkspaceFeedback } from './components/WorkspaceFeedback';
import { WorkspacePage } from './components/WorkspacePage';
import { AddModalType, AddRecordModal } from './components/AddRecordModal';
import { dashboardDemoData } from './data/dashboardDemoData';
import {
  initialAgreements,
  initialAuditLogs,
  initialClients,
  initialInvoices,
  initialKhedmaSubscriptions,
  initialQuotations,
  initialSaudiEmployees,
  initialServices,
  initialStaffUsers,
  initialTasks,
} from './data/mockData';
import {
  AdminTab,
  Agreement,
  AuditLogEntry,
  Client,
  ClientPortalCred,
  ClientTask,
  CompanySettings,
  Invoice,
  KhedmaSubscription,
  Language,
  PageId,
  PlanPricing,
  Quotation,
  SaudiEmployee,
  SecuritySettings,
  ServiceCatalogItem,
  StaffUser,
  TaskPlatform,
  TaskStatus,
  WorkItem,
} from './types/crm';
import {
  addDaysISO,
  formatDisplayDate,
  nextSequentialCode,
  nowRiyadhStamp,
  todayISO,
} from './utils/crmHelpers';

const ClientDossierView = lazy(() => import('./components/ClientDossierView').then((module) => ({ default: module.ClientDossierView })));
const ClientTasksView = lazy(() => import('./components/ClientTasksView').then((module) => ({ default: module.ClientTasksView })));
const OperationsViews = lazy(() => import('./components/OperationsViews').then((module) => ({ default: module.OperationsViews })));
const ComplianceSecurityViews = lazy(() => import('./components/ComplianceSecurityViews').then((module) => ({ default: module.ComplianceSecurityViews })));
const AdminCenterView = lazy(() => import('./components/AdminCenterView').then((module) => ({ default: module.AdminCenterView })));
const EmployeeTasksView = lazy(() => import('./components/EmployeeTasksView').then((module) => ({ default: module.EmployeeTasksView })));

interface ChunkErrorBoundaryState {
  hasError: boolean;
}

class ChunkErrorBoundary extends Component<
  { resetKey: string; children: ReactNode },
  ChunkErrorBoundaryState
> {
  state: ChunkErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ChunkErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Handled cleanly via fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="crm-card mx-auto my-12 max-w-md rounded-2xl p-6 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
            <RefreshCw size={20} />
          </div>
          <h3 className="mt-3 text-base font-extrabold">Page Reload Needed</h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            A new CRM update was deployed or this module failed to load.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="brand-cta mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <RefreshCw size={13} /> Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const query = new URLSearchParams(window.location.search);
const isDemoWorkspace = query.get('demo') === '1';
// Supabase appends `#access_token=...&type=recovery` when a reset-password
// email link is opened. Remember it so we show the Set New Password screen
// instead of logging the user straight into the dashboard.
const openedFromRecoveryLink = openedFromPasswordRecovery;
// The trend samples have their own storage so existing demo edits are preserved.
const demoPrefix = query.get('sample') === 'trends' ? 'demo_trends_' : 'demo_';

function usePersistedState<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>, (next: T) => boolean] {
  const storageKey = isDemoWorkspace ? `${demoPrefix}${key}` : key;
  const [state, setState] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  const lastStored = useRef<T | undefined>(undefined);
  useEffect(() => {
    if (Object.is(lastStored.current, state)) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      lastStored.current = state;
    } catch {
      // Existing in-memory updates remain usable if storage is unavailable.
    }
  }, [storageKey, state]);

  const saveNow = (next: T) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      return false;
    }
    lastStored.current = next;
    setState(next);
    return true;
  };
  return [state, setState, saveNow];
}

const defaultCompanySettings: CompanySettings = {
  companyName: 'KH Dream Services Ltd',
  crNumber: '1010482910',
  vatNumber: '310482910200003',
  currency: 'SAR',
  invoicePrefix: 'TMC',
  timezone: 'Asia/Riyadh (UTC+3)',
  vatEnabled: true,
  showVatOnInvoice: true,
  vatRate: 15,
};

const defaultSecuritySettings: SecuritySettings = {
  enforce2FA: false,
  sessionTimeout: '60 minutes',
};

const defaultVendors = ['Direct Placement', 'Al-Riyadh HR Solutions', 'Nitaqat Partner Co.'];
const defaultPlanPrices: PlanPricing = { Basic: 500, Standard: 950, Premium: 1500 };

const VALID_PAGES: readonly PageId[] = [
  'dashboard',
  'client-dossier',
  'client-list',
  'client-tasks',
  'agreements',
  'quotations',
  'new-invoice',
  'invoices',
  'manage-services',
  'saudization',
  'khedma',
  'staff-security',
  'employee-tasks',
  'settings',
];

function parseRouteFromHash(): { page: PageId; clientId?: string } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { page: 'dashboard' };
  const [segment, param] = raw.split('/');
  const page = VALID_PAGES.includes(segment as PageId) ? (segment as PageId) : 'dashboard';
  return { page, clientId: param || undefined };
}

export function App() {
  const [activePage, setActivePage] = useState<PageId>(() => parseRouteFromHash().page);
  const [adminTab, setAdminTab] = useState<AdminTab>('profile');
  const [authSession, setAuthSession] = usePersistedState<AuthSessionUser | null>(
    'kh_crm_auth_session',
    isDemoWorkspace
      ? { id: 'demo-user', email: 'admin@khdream.sa', fullName: 'KH Rahul', provider: 'local' }
      : null
  );
  const [clientEditor, setClientEditor] = useState<{ open: boolean; client: Client | null }>({
    open: false,
    client: null,
  });
  const [importClientsOpen, setImportClientsOpen] = useState(false);
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);
  const [adminName, setAdminName] = usePersistedState('kh_crm_admin_name', 'KH Rahul');
  const [adminEmail, setAdminEmail] = usePersistedState('kh_crm_admin_email', 'admin@khdream.sa');
  const [adminPhone, setAdminPhone] = usePersistedState('kh_crm_admin_phone', '+966 50 482 9102');
  const [adminAvatar, setAdminAvatar] = usePersistedState<string | undefined>('kh_crm_admin_avatar', undefined);
  const [lang, setLang] = usePersistedState<Language>('kh_crm_lang', 'en');
  const [darkMode, setDarkMode] = usePersistedState('kh_crm_dark', false);
  const [companySettings, setCompanySettings] = usePersistedState<CompanySettings>(
    'kh_crm_company',
    defaultCompanySettings
  );
  const [securitySettings, setSecuritySettings] = usePersistedState<SecuritySettings>(
    'kh_crm_security',
    defaultSecuritySettings
  );
  const [vendors, setVendors] = usePersistedState<string[]>('kh_crm_vendors', defaultVendors);
  const [planPrices, setPlanPrices] = usePersistedState<PlanPricing>('kh_crm_plans', defaultPlanPrices);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [addModalType, setAddModalType] = useState<AddModalType>(null);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<{ id: number; message: string; error: boolean; completedTaskId?: string } | null>(null);
  const [unlockPass, setUnlockPass] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(openedFromRecoveryLink);
  const recoveryLinkRef = useRef(openedFromRecoveryLink);

  const [clients, setClients, saveClients] = usePersistedState<Client[]>('kh_crm_clients', isDemoWorkspace ? dashboardDemoData.clients : initialClients);
  const [selectedClientId, setSelectedClientId] = useState<string>(() => {
    const fromHash = parseRouteFromHash().clientId;
    if (fromHash && clients.some((c) => c.id === fromHash)) return fromHash;
    return clients[0]?.id ?? initialClients[0].id;
  });
  const [agreements, setAgreements, saveAgreements] = usePersistedState<Agreement[]>('kh_crm_agreements', isDemoWorkspace ? dashboardDemoData.agreements : initialAgreements);
  const [quotations, setQuotations, saveQuotations] = usePersistedState<Quotation[]>('kh_crm_quotations', isDemoWorkspace ? dashboardDemoData.quotations : initialQuotations);
  const [invoices, setInvoices, saveInvoices] = usePersistedState<Invoice[]>('kh_crm_invoices', isDemoWorkspace ? dashboardDemoData.invoices : initialInvoices);
  const [services, setServices, saveServices] = usePersistedState<ServiceCatalogItem[]>('kh_crm_services', initialServices);
  const [tasks, setTasks, saveTasks] = usePersistedState<ClientTask[]>('kh_crm_tasks', isDemoWorkspace ? dashboardDemoData.tasks : initialTasks);
  const [saudiEmployees, setSaudiEmployees, saveSaudiEmployees] = usePersistedState<SaudiEmployee[]>('kh_crm_saudi', initialSaudiEmployees);
  const [khedmaSubs, setKhedmaSubs, saveKhedmaSubs] = usePersistedState<KhedmaSubscription[]>('kh_crm_khedma', isDemoWorkspace ? [] : initialKhedmaSubscriptions);
  const [staffUsers, setStaffUsers, saveStaffUsers] = usePersistedState<StaffUser[]>('kh_crm_staff', initialStaffUsers);
  const [auditLogs, setAuditLogs] = usePersistedState<AuditLogEntry[]>('kh_crm_audit', isDemoWorkspace ? [] : initialAuditLogs);
  const [workItems, setWorkItems] = usePersistedState<WorkItem[]>('kh_crm_work', []);
  const [workspaceCtx, setWorkspaceCtx] = useState<WorkspaceContext>({
    workspaceOwnerId: '',
    role: 'ADMIN',
    permissions: ['Clients', 'Invoices', 'Tasks', 'Documents', 'Admin'],
    status: 'Active',
    isOwner: true,
  });
  const [workspaceVersion, setWorkspaceVersion] = useState(0);
  const workspaceCtxRef = useRef(workspaceCtx);
  useEffect(() => {
    workspaceCtxRef.current = workspaceCtx;
  }, [workspaceCtx]);
  const portalMigrationRef = useRef(false);

  // Keep the file-storage helper pointed at the same workspace folder tree.
  useEffect(() => {
    setWorkspaceOwnerId(workspaceCtx.workspaceOwnerId || authSession?.id || '');
  }, [workspaceCtx.workspaceOwnerId, authSession?.id]);

  // One-time migration: move legacy plaintext portal passwords into the vault.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    if (portalMigrationRef.current) return;
    const owner = workspaceCtx.workspaceOwnerId || authSession?.id || '';
    if (!owner || owner.startsWith('local-') || authSession?.provider !== 'supabase') return;
    const isLegacy = (pwd: string | undefined) => {
      const value = (pwd ?? '').trim();
      if (!value) return false;
      return !/^[\u2022\uFFFD\s]+$/.test(value);
    };
    const hasLegacy = clients.some((c) =>
      (c.portals ?? []).some((p) => !p.hasSecret && isLegacy(p.password))
    );
    if (!hasLegacy) return;
    portalMigrationRef.current = true;
    (async () => {
      let changed = false;
      const next: Client[] = [];
      for (const c of clients) {
        let clientChanged = false;
        const portals: ClientPortalCred[] = [];
        for (const p of c.portals ?? []) {
          if (!p.hasSecret && isLegacy(p.password)) {
            const saved = await setPortalSecret(c.clientCode, p.id, p.password, owner);
            if (saved.ok) {
              portals.push({ ...p, password: '', hasSecret: true });
              clientChanged = true;
              continue;
            }
          }
          portals.push(p);
        }
        if (clientChanged) {
          changed = true;
          next.push({ ...c, portals });
        } else {
          next.push(c);
        }
      }
      if (changed) setClients(next);
    })();
  }, [clients, workspaceCtx.workspaceOwnerId, authSession?.id, authSession?.provider, setClients]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (recoveryLinkRef.current) return; // keep the Set New Password screen
      if (data.session?.user) {
        const u = data.session.user;
        setAuthSession({
          id: u.id,
          email: u.email ?? 'admin@khdream.sa',
          fullName: String(u.user_metadata?.full_name || 'KH Admin'),
          mobile: String(u.user_metadata?.mobile || ''),
          provider: 'supabase',
        });
      }
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    // Opening a recovery link must not drop straight into a cached dashboard.
    if (recoveryLinkRef.current) {
      setAuthSession(null);
      setRecoveryMode(true);
    }
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        recoveryLinkRef.current = true;
        setRecoveryMode(true);
        setAuthSession(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authSession || authSession.provider !== 'supabase') {
      setWorkspaceCtx({
        workspaceOwnerId: authSession?.id ?? '',
        role: 'ADMIN',
        permissions: ['Clients', 'Invoices', 'Tasks', 'Documents', 'Admin'],
        status: 'Active',
        isOwner: true,
      });
      return;
    }
    let cancelled = false;
    resolveWorkspaceContext(authSession.id, authSession.email).then((ctx) => {
      if (cancelled) return;
      setWorkspaceCtx(ctx);
      if (ctx.status === 'Suspended') return;
      const uid = ctx.workspaceOwnerId || authSession.id;
      Promise.all([
        loadCollectionFromPostgres<Client[]>(uid, 'clients'),
        loadCollectionFromPostgres<Invoice[]>(uid, 'invoices'),
        loadCollectionFromPostgres<Agreement[]>(uid, 'agreements'),
        loadCollectionFromPostgres<Quotation[]>(uid, 'quotations'),
        loadCollectionFromPostgres<ClientTask[]>(uid, 'tasks'),
        loadCollectionFromPostgres<CompanySettings>(uid, 'company'),
        loadCollectionFromPostgres<StaffUser[]>(uid, 'staff'),
        loadCollectionFromPostgres<WorkItem[]>(uid, 'work'),
        loadCollectionFromPostgres<ServiceCatalogItem[]>(uid, 'services'),
        loadCollectionFromPostgres<SaudiEmployee[]>(uid, 'saudi'),
        loadCollectionFromPostgres<KhedmaSubscription[]>(uid, 'khedma'),
        loadCollectionFromPostgres<SecuritySettings>(uid, 'security'),
        loadCollectionFromPostgres<AuditLogEntry[]>(uid, 'audit'),
      ]).then(([c, i, a, q, t, cfg, st, wk, sv, sd, kh, sec, aud]) => {
        if (cancelled) return;
        if (c) setClients(c);
        if (i) setInvoices(i);
        if (a) setAgreements(a);
        if (q) setQuotations(q);
        if (t) setTasks(t);
        if (cfg) setCompanySettings(cfg);
        if (st) setStaffUsers(st);
        if (wk) setWorkItems(wk);
        if (sv) setServices(sv);
        if (sd) setSaudiEmployees(sd);
        if (kh) setKhedmaSubs(kh);
        if (sec) setSecuritySettings(sec);
        if (aud) setAuditLogs(aud);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [authSession?.id, authSession?.email, authSession?.provider, workspaceVersion]);

  // Re-check team membership every minute / on tab focus so an employee who was
  // just added to the workspace gets access without signing out and back in.
  useEffect(() => {
    if (!authSession || authSession.provider !== 'supabase') return;
    let cancelled = false;
    const checkAccess = async () => {
      const ctx = await resolveWorkspaceContext(authSession.id, authSession.email);
      if (cancelled) return;
      const prev = workspaceCtxRef.current;
      const changed =
        prev.workspaceOwnerId !== ctx.workspaceOwnerId ||
        prev.role !== ctx.role ||
        prev.status !== ctx.status ||
        prev.permissions.join('|') !== ctx.permissions.join('|');
      if (!changed) return;
      setWorkspaceCtx(ctx);
      setWorkspaceVersion((v) => v + 1);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void checkAccess();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(onVisible, 60_000);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [authSession?.id, authSession?.email, authSession?.provider]);

  useEffect(() => {
    if (!authSession || authSession.provider !== 'supabase' || workspaceCtx.status === 'Suspended') return;
    const uid = workspaceCtx.workspaceOwnerId || authSession.id;
    const timer = window.setTimeout(() => {
      void syncCollectionToPostgres(uid, 'clients', clients);
      void syncCollectionToPostgres(uid, 'invoices', invoices);
      void syncCollectionToPostgres(uid, 'agreements', agreements);
      void syncCollectionToPostgres(uid, 'quotations', quotations);
      void syncCollectionToPostgres(uid, 'tasks', tasks);
      void syncCollectionToPostgres(uid, 'company', companySettings);
      void syncCollectionToPostgres(uid, 'staff', staffUsers);
      void syncCollectionToPostgres(uid, 'work', workItems);
      void syncCollectionToPostgres(uid, 'services', services);
      void syncCollectionToPostgres(uid, 'saudi', saudiEmployees);
      void syncCollectionToPostgres(uid, 'khedma', khedmaSubs);
      void syncCollectionToPostgres(uid, 'security', securitySettings);
      void syncCollectionToPostgres(uid, 'audit', auditLogs);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [
    authSession,
    workspaceCtx.workspaceOwnerId,
    workspaceCtx.status,
    clients,
    invoices,
    agreements,
    quotations,
    tasks,
    companySettings,
    staffUsers,
    workItems,
    services,
    saudiEmployees,
    khedmaSubs,
    securitySettings,
    auditLogs,
  ]);

  useEffect(() => {
    if (!canAccessPage(activePage, workspaceCtx.permissions, workspaceCtx.role)) {
      setActivePage('dashboard');
    }
  }, [activePage, workspaceCtx.permissions, workspaceCtx.role]);

  useEffect(() => {
    const nextHash =
      activePage === 'client-dossier' && selectedClientId
        ? `#/client-dossier/${selectedClientId}`
        : `#/${activePage}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, [activePage, selectedClientId]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseRouteFromHash();
      setActivePage(parsed.page);
      if (parsed.clientId) setSelectedClientId(parsed.clientId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const saveError = lang === 'ar' ? 'تعذر الحفظ على هذا الجهاز. حاول مرة أخرى.' : 'Could not save on this device. Try again.';
  const showFeedback = (message: string, options: { error?: boolean; completedTaskId?: string } = {}) =>
    setFeedback((current) => ({ id: (current?.id ?? 0) + 1, message, error: options.error ?? false, completedTaskId: options.completedTaskId }));

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(null), feedback.error ? 4500 : 2300);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  const updateTaskStatus = (id: string, status: TaskStatus) => {
    const task = tasks.find((entry) => entry.id === id);
    if (!task || task.status === status) return;
    const saved = saveTasks(tasks.map((entry) => entry.id === id ? { ...entry, status } : entry));
    if (!saved) showFeedback(saveError, { error: true });
    else if (status === 'Completed') showFeedback(lang === 'ar' ? 'اكتملت المهمة' : 'Task completed', { completedTaskId: id });
  };

  const logAudit = (event: string, category: AuditLogEntry['category'], details: string) => {
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: nowRiyadhStamp(),
        event,
        category,
        user: adminName || 'kh.admin',
        ipCountry: 'Riyadh, SA',
        details,
      },
      ...prev,
    ]);
  };

  const effectiveInvoices = invoices.map((inv) => ({
    ...inv,
    status: computeInvoiceStatus(inv.total, inv.paid, inv.dueDate),
  }));

  const overdueCount = effectiveInvoices.filter((i) => i.status === 'Overdue').length;

  const openDossier = (clientId: string) => {
    setSelectedClientId(clientId);
    setActivePage('client-dossier');
  };

  const nextInvoiceNo = nextSequentialCode(
    companySettings.invoicePrefix || 'TMC',
    invoices.map((i) => i.invoiceNo),
    101,
    3
  );

  const handleSaveModal = (
    type: Exclude<AddModalType, null>,
    p: Record<string, string>
  ) => {
    const nowId = String(Date.now());
    let saved = false;
    const today = todayISO();
    const targetClient = clients.find((c) => c.id === p.f2) ?? clients[0];

    if (type === 'client') {
      const code = nextSequentialCode('KHD-', clients.map((c) => c.clientCode), 101, 4);
      const newClient: Client = {
        id: `cl-${nowId}`,
        clientCode: code,
        companyName: p.f1 || 'New Client Company',
        arabicName: p.f1 || 'شركة جديدة',
        name: p.f2 || 'Authorized Representative',
        crNumber: p.f3 || '1010990011',
        misaNumber: 'Pending',
        licenceType: 'Commercial',
        commercialActivity: 'General Services',
        shortAddress: 'Riyadh · KSA',
        idIqama: '1090000000',
        dob: '1990-01-01',
        nationality: 'Saudi Arabia',
        clientType: p.f4 === 'Khedma' ? 'Khedma' : 'Main',
        phone: '+966 50 000 0000',
        email: 'contact@company.sa',
        address: 'Riyadh',
        city: 'Riyadh',
        country: 'Saudi Arabia',
        status: 'Active',
        createdAt: today,
        portals: [],
        documents: [],
        files: [],
        members: [],
      };
      saved = saveClients([newClient, ...clients]);
      if (saved) logAudit('Client Created', 'Admin & Backups', `Added ${newClient.companyName} (${code})`);
    } else if (type === 'agreement') {
      const code = nextSequentialCode('KHD-AGR-', agreements.map((a) => a.code), 101, 4);
      const category = p.f3 === 'Formation' ? 'Formation' : 'Khedma';
      saved = saveAgreements([
        {
          id: `ag-${nowId}`,
          code,
          category,
          tier: 'Standard',
          title: p.f1 || 'Service Agreement',
          clientName: targetClient?.companyName || 'Kh Dream Company',
          date: today,
          value: Number(p.f4) || 1500,
          status: 'Active',
        },
        ...agreements,
      ]);
    } else if (type === 'quotation') {
      const code = nextSequentialCode('KHD-QT-', quotations.map((q) => q.code), 101, 4);
      saved = saveQuotations([
        {
          id: `qt-${nowId}`,
          code,
          title: p.f1 || 'Formation Proposal',
          clientName: targetClient?.companyName || 'Kh Dream Company',
          date: today,
          validUntil: addDaysISO(today, 15),
          total: Number(p.f4) || 2500,
          status: 'Sent',
        },
        ...quotations,
      ]);
    } else if (type === 'invoice') {
      const srv = services.find((s) => s.id === p.f3);
      const dueISO = p.f5 || addDaysISO(today, 10);
      const invNo = p.f1.trim() || nextInvoiceNo;
      const totalAmt = p.f4.trim() !== '' && Number.isFinite(Number(p.f4)) ? Number(p.f4) : (srv?.defaultPrice ?? 1000);
      saved = saveInvoices([
        {
          id: `inv-${nowId}`,
          invoiceNo: invNo,
          clientId: targetClient?.id ?? 'cl-1',
          clientName: targetClient?.companyName ?? 'Kh Dream Company',
          issueDate: today,
          dueDate: formatDisplayDate(dueISO),
          total: totalAmt,
          paid: 0,
          status: computeInvoiceStatus(totalAmt, 0, dueISO),
          serviceName: srv?.name,
        },
        ...invoices,
      ]);
      if (saved) logAudit('Invoice Issued', 'Admin & Backups', `Created invoice ${invNo} for ${targetClient?.companyName ?? 'Client'}`);
    } else if (type === 'service') {
      const code = nextSequentialCode('SRV-', services.map((s) => s.code), 1, 3);
      saved = saveServices([
        ...services,
        {
          id: `srv-${nowId}`,
          code,
          name: p.f1 || 'Custom PRO Service',
          category: (['Formation', 'Renewal', 'Government', 'Khedma', 'Saudization'].includes(p.f3)
            ? p.f3
            : 'Other') as ServiceCatalogItem['category'],
          defaultPrice: Number(p.f4) || 750,
        },
      ]);
    } else if (type === 'task') {
      saved = saveTasks([
        {
          id: `tk-${nowId}`,
          title: p.f1 || 'New Operational Task',
          clientId: targetClient?.id ?? 'cl-1',
          clientName: targetClient?.companyName ?? 'Kh Dream Company',
          platform: (p.f3 as TaskPlatform) || 'MISA',
          assignee: adminName,
          dueDate: p.f5 || addDaysISO(today, 7),
          priority: 'High',
          status: 'New',
        },
        ...tasks,
      ]);
    } else if (type === 'saudi') {
      saved = saveSaudiEmployees([
        {
          id: `sa-${nowId}`,
          name: p.f1 || 'Saudi Employee',
          nationalId: p.f3 || '1088001122',
          mobile: '+966 50 111 2233',
          clientName: targetClient?.companyName || 'Kh Dream Company',
          vendor: vendors[0] || 'Direct Placement',
          startDate: today,
          renewalDate: addDaysISO(today, 365),
          salary: 4000,
          status: 'Valid',
        },
        ...saudiEmployees,
      ]);
    } else if (type === 'khedma') {
      const plan = p.f3 === 'Premium' || p.f3 === 'Standard' ? p.f3 : 'Basic';
      saved = saveKhedmaSubs([
        {
          id: `kh-${nowId}`,
          clientId: targetClient?.id ?? 'cl-1',
          clientCode: targetClient?.clientCode ?? nextSequentialCode('KHD-', khedmaSubs.map((x) => x.clientCode), 101, 4),
          clientName: targetClient?.companyName || 'Kh Dream Company',
          contact: `${targetClient?.name ?? 'Contact'} · ${targetClient?.phone ?? '+966 50 000 0000'}`,
          plan,
          monthlyFee: Number(p.f4) || planPrices[plan],
          startDate: today,
          nextRenewal: addDaysISO(today, 30),
          daysLeft: 30,
          status: 'Valid',
        },
        ...khedmaSubs,
      ]);
    } else if (type === 'staff') {
      saved = saveStaffUsers([
        ...staffUsers,
        {
          id: `st-${nowId}`,
          fullName: p.f1 || 'Staff Member',
          username: p.f3 || 'staff.user',
          email: p.f4 || 'staff@khdream.sa',
          role: 'STAFF',
          permissions: ['Tasks', 'Documents'],
          twoFA: securitySettings.enforce2FA,
          status: 'Active',
          lastLogin: 'Just now',
        },
      ]);
      if (saved) logAudit('Staff Account Created', 'Admin & Backups', `Added staff user ${p.f1 || 'Staff Member'}`);
    }
    if (saved) showFeedback(lang === 'ar' ? 'تم الحفظ' : 'Saved');
    return saved;
  };

  const handleDownloadBackup = () => {
    const payload = JSON.stringify(
      {
        clients,
        agreements,
        quotations,
        invoices,
        services,
        tasks,
        saudiEmployees,
        khedmaSubs,
        staffUsers,
        workItems,
        companySettings,
        securitySettings,
        vendors,
        planPrices,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kh-dream-crm-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logAudit('Full JSON Backup Downloaded', 'Admin & Backups', 'Exported complete workspace state');
  };

  const handleImportBackup = (raw: string) => {
    try {
      const data = JSON.parse(raw);
      if (Array.isArray(data.clients)) setClients(data.clients);
      if (Array.isArray(data.agreements)) setAgreements(data.agreements);
      if (Array.isArray(data.quotations)) setQuotations(data.quotations);
      if (Array.isArray(data.invoices)) setInvoices(data.invoices);
      if (Array.isArray(data.services)) setServices(data.services);
      if (Array.isArray(data.tasks)) setTasks(data.tasks);
      if (Array.isArray(data.saudiEmployees)) setSaudiEmployees(data.saudiEmployees);
      if (Array.isArray(data.khedmaSubs)) setKhedmaSubs(data.khedmaSubs);
      if (Array.isArray(data.staffUsers)) setStaffUsers(data.staffUsers);
      if (Array.isArray(data.workItems)) setWorkItems(data.workItems);
      if (data.companySettings) setCompanySettings(data.companySettings);
      if (data.securitySettings) setSecuritySettings(data.securitySettings);
      if (Array.isArray(data.vendors)) setVendors(data.vendors);
      if (data.planPrices) setPlanPrices(data.planPrices);
      logAudit('Workspace Backup Restored', 'Admin & Backups', 'Imported JSON workspace backup');
      alert('Full workspace backup restored successfully.');
    } catch {
      alert('Invalid JSON backup file.');
    }
  };

  const handleAddStaffMember = (newEmp: NewStaffPayload) => {
    const created: StaffUser = {
      id: `st-${Date.now()}`,
      fullName: newEmp.fullName,
      username: newEmp.username,
      email: newEmp.email,
      role: newEmp.role,
      department: newEmp.department,
      jobTitle: newEmp.jobTitle,
      phone: newEmp.phone,
      avatarDataUrl: newEmp.avatarDataUrl,
      employeeCode: newEmp.employeeCode,
      joinedDate: newEmp.joinedDate,
      permissions: newEmp.permissions,
      twoFA: true,
      status: 'Active',
      lastLogin: 'Never logged in',
    };
    saveStaffUsers([...staffUsers, created]);
    if (authSession?.provider === 'supabase') {
      void syncWorkspaceMember(
        workspaceCtx.workspaceOwnerId || authSession.id,
        newEmp.email,
        newEmp.role,
        newEmp.permissions,
        'Active'
      );
    }
    logAudit('Employee Added', 'Admin & Backups', `${newEmp.fullName} (${newEmp.department})`);
  };

  const handleUpdateStaffMember = (id: string, nextEmp: NewStaffPayload) => {
    const target = staffUsers.find((u) => u.id === id);
    saveStaffUsers(
      staffUsers.map((u) =>
        u.id === id
          ? {
              ...u,
              fullName: nextEmp.fullName,
              email: nextEmp.email,
              role: nextEmp.role,
              department: nextEmp.department,
              jobTitle: nextEmp.jobTitle,
              phone: nextEmp.phone,
              avatarDataUrl: nextEmp.avatarDataUrl,
              employeeCode: nextEmp.employeeCode,
              joinedDate: nextEmp.joinedDate,
              permissions: nextEmp.permissions,
            }
          : u
      )
    );
    if (authSession?.provider === 'supabase') {
      void syncWorkspaceMember(
        workspaceCtx.workspaceOwnerId || authSession.id,
        nextEmp.email,
        nextEmp.role,
        nextEmp.permissions,
        target?.status ?? 'Active'
      );
    }
    logAudit('Employee Updated', 'Admin & Backups', `Updated profile for ${nextEmp.fullName}`);
  };

  if (!authSession) {
    return (
      <AuthView
        recoveryMode={recoveryMode}
        onRecoveryExit={() => {
          recoveryLinkRef.current = false;
          setRecoveryMode(false);
        }}
        onAuthenticated={(user) => {
          recoveryLinkRef.current = false;
          setRecoveryMode(false);
          setAuthSession(user);
          setAdminName(user.fullName);
          setAdminEmail(user.email);
          if (user.mobile) setAdminPhone(user.mobile);
          logAudit('Signed In', 'Logins', `Authenticated ${user.email} (${user.provider})`);
        }}
        onDemoAccess={
          isDemoWorkspace
            ? () => {
                setAuthSession({
                  id: 'local-guest',
                  email: adminEmail,
                  fullName: adminName,
                  mobile: adminPhone,
                  provider: 'local',
                });
              }
            : undefined
        }
      />
    );
  }

  if (workspaceCtx.status === 'Suspended') {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ backgroundColor: 'var(--bg-page)' }}>
        <div className="crm-card w-full max-w-md space-y-4 rounded-2xl p-6 text-center shadow-xl">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-rose-500/15 text-[#dc1e2a]">
            <ShieldAlert size={24} />
          </div>
          <h2 className="text-xl font-bold">Account Suspended</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Your workspace access ({authSession.email}) has been suspended by the Administrator.
          </p>
          <button
            type="button"
            onClick={() => {
              if (isSupabaseConfigured && supabase) void supabase.auth.signOut();
              setAuthSession(null);
            }}
            className="brand-cta w-full rounded-xl py-2.5 text-sm"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (locked) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ backgroundColor: 'var(--bg-page)' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setLocked(false);
            setUnlockPass('');
            logAudit('Workspace Unlocked', 'Logins', `Session resumed by ${adminName}`);
          }}
          className="crm-card w-full max-w-sm space-y-5 rounded-2xl p-7 text-center"
        >
          <div className="flex justify-center">
            <TransparentLogo src="./kh-logo.jpg" alt="KH Dream" className="h-14 w-auto" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold" style={{ color: 'var(--text-primary)' }}>
              Workspace Locked
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Signed in as <strong>{adminName}</strong> ({adminEmail})
            </p>
          </div>
          <input
            type="password"
            value={unlockPass}
            onChange={(e) => setUnlockPass(e.target.value)}
            placeholder="Enter password to unlock (or click Unlock)"
            className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#1b2566]"
            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
          />
          <button
            type="submit"
            className="brand-cta inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm"
          >
            <Lock size={15} /> Unlock Workspace
          </button>
        </form>
      </div>
    );
  }

  const effectiveSaudi = saudiEmployees.map((emp) => {
    const left = daysUntil(emp.renewalDate);
    const status: SaudiEmployee['status'] =
      left < 0 ? 'Overdue' : left <= 30 ? 'Near Renewal' : 'Valid';
    return { ...emp, status };
  });

  const effectiveKhedma = khedmaSubs.map((sub) => {
    const left = daysUntil(sub.nextRenewal);
    const status: KhedmaSubscription['status'] =
      sub.status === 'Cancelled'
        ? 'Cancelled'
        : left < 0
        ? 'Overdue'
        : left <= 7
        ? 'Due Soon'
        : 'Valid';
    return { ...sub, daysLeft: left, status };
  });

  const headerNotifications = [
    ...effectiveInvoices
      .filter((inv) => inv.status === 'Overdue')
      .slice(0, 4)
      .map((inv) => ({
        id: `inv-${inv.id}`,
        title: `${inv.invoiceNo} · ${inv.clientName}`,
        subtitle: `Overdue · ${inv.dueDate}`,
        badge: `${Math.max(0, inv.total - inv.paid).toLocaleString()} SAR`,
        tone: 'red' as const,
        target: 'invoices' as const,
      })),
    ...clients
      .flatMap((c) =>
        c.documents
          .map((d) => ({ ...d, clientId: c.id, clientName: c.companyName, daysLeft: daysUntil(d.expiryDate) }))
          .filter((d) => d.daysLeft <= 60)
      )
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 4)
      .map((doc) => ({
        id: `doc-${doc.id}`,
        title: `${doc.title} · ${doc.clientName}`,
        subtitle: `Expiry · ${doc.expiryDate}`,
        badge: doc.daysLeft < 0 ? `${Math.abs(doc.daysLeft)}d overdue` : `${doc.daysLeft}d left`,
        tone: 'amber' as const,
        target: 'client-dossier' as const,
        clientId: doc.clientId,
      })),
    ...tasks
      .filter((tk) => tk.priority === 'High' && tk.status !== 'Completed')
      .slice(0, 3)
      .map((tk) => ({
        id: `task-${tk.id}`,
        title: tk.title,
        subtitle: `${tk.clientName} · ${tk.dueDate}`,
        badge: tk.priority,
        tone: 'navy' as const,
        target: 'client-tasks' as const,
      })),
  ];

  return (
    <div className="flex min-h-screen flex-col lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <Header
        lang={lang}
        onToggleLang={setLang}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onOpenSearch={() => setSearchOpen(true)}
        notifications={headerNotifications}
        onNavigate={setActivePage}
        onOpenClient={openDossier}
        onOpenAdminTab={(tab) => {
          setAdminTab(tab);
          setActivePage('staff-security');
        }}
        onOpenMobile={() => setMobileOpen(true)}
        onOpenDashboard={() => {
          setActivePage('dashboard');
          setMobileOpen(false);
        }}
        onLogout={() => {
          logAudit('Signed Out', 'Logins', `Session ended by ${adminName}`);
          if (isSupabaseConfigured && supabase) void supabase.auth.signOut();
          setAuthSession(null);
        }}
        adminName={adminName}
        adminEmail={adminEmail}
      />

      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onNewInvoice={() => {
          setActivePage('invoices');
          setAddModalType('invoice');
        }}
        clientCount={clients.length}
        overdueCount={overdueCount}
        lang={lang}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        permissions={workspaceCtx.permissions}
        userRole={workspaceCtx.role}
      />

      <div className={`flex min-w-0 flex-1 flex-col lg:col-start-2 lg:row-start-2${activePage === 'dashboard' ? ' bg-[#f5efe0] dark:bg-transparent' : ''}`}>
        {/* Centered theme-matched logo watermark behind main workspace */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center pt-[66px] select-none lg:ps-[210px]"
        >
          <TransparentLogo
            src="./kh-logo.jpg"
            alt=""
            className={`workspace-watermark h-auto object-contain ${activePage === 'dashboard' ? 'dashboard-watermark w-[min(600px,81vw)]' : 'w-[min(420px,55vw)]'}`}
          />
        </div>

        <main className="relative z-10 mx-auto w-full max-w-[1450px] flex-1 px-4 pt-8 pb-12 sm:px-7">
          {isDemoWorkspace && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-950 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100">
              <span className="font-bold">{lang === 'ar' ? 'مساحة تجريبية' : 'Demo workspace'}</span>
              <a className="font-semibold underline-offset-2 hover:underline focus-visible:underline" href={window.location.pathname}>
                {lang === 'ar' ? 'العودة إلى مساحة العمل' : 'Exit demo'}
              </a>
            </div>
          )}
          <ChunkErrorBoundary resetKey={activePage}>
          <WorkspacePage page={activePage} loadingLabel={lang === 'ar' ? 'جاري تحميل الصفحة…' : 'Loading page…'}>
            {activePage === 'dashboard' && (
              <DashboardView
                lang={lang}
                clients={clients}
                agreements={agreements}
                quotations={quotations}
                invoices={effectiveInvoices}
                tasks={tasks}
                onNavigate={setActivePage}
                onOpenAddModal={(type) => {
                  if (type === 'client') setClientEditor({ open: true, client: null });
                  else if (type === 'invoice') setActivePage('new-invoice');
                  else setAddModalType(type);
                }}
              />
            )}

            {activePage === 'client-dossier' && (
              <ClientDossierView
                clients={
                  workspaceCtx.role === 'STAFF'
                    ? clients.filter(
                        (c) =>
                          (c.accountManager ?? '').toLowerCase() ===
                          (authSession?.email ?? '').toLowerCase()
                      )
                    : clients
                }
                selectedClientId={selectedClientId}
                onSelectClient={setSelectedClientId}
                invoices={effectiveInvoices}
                tasks={tasks}
                saudiEmployees={saudiEmployees}
                companySettings={companySettings}
                onUpdateClient={(updated) =>
                  setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
                }
                onEditClient={(c) => setClientEditor({ open: true, client: c })}
                onAudit={(event, details) => logAudit(event, 'Portal Access', details)}
              />
            )}

            {activePage === 'client-tasks' && (
              <ClientTasksView
                tasks={tasks}
                clients={clients}
                lang={lang}
                adminName={adminName}
                staffNames={staffUsers.map((u) => u.fullName)}
                saveError={saveError}
                completedTaskId={feedback?.completedTaskId}
                onAddTask={(task) => saveTasks([{ ...task, id: `tk-${Date.now()}` }, ...tasks])}
                onUpdateStatus={updateTaskStatus}
                onDeleteTask={(id) => setTasks((prev) => prev.filter((t) => t.id !== id))}
              />
            )}

            {activePage === 'new-invoice' && (
              <NewInvoiceView
                clients={clients}
                services={services}
                companySettings={companySettings}
                nextInvoiceNo={nextInvoiceNo}
                onCreateInvoice={(inv) => {
                  const created: Invoice = { ...inv, id: `inv-${Date.now()}` };
                  const saved = saveInvoices([created, ...invoices]);
                  if (saved) {
                    logAudit('Invoice Issued', 'Admin & Backups', `Issued ${created.invoiceNo} for ${created.clientName}`);
                    showFeedback(lang === 'ar' ? 'تم إصدار الفاتورة' : `Issued ${created.invoiceNo}`);
                  }
                  return saved;
                }}
                onPreviewInvoice={setPrintInvoice}
                onCancel={() => setActivePage('invoices')}
              />
            )}

            {(activePage === 'client-list' ||
              activePage === 'agreements' ||
              activePage === 'quotations' ||
              activePage === 'invoices' ||
              activePage === 'manage-services') && (
              <OperationsViews
                page={activePage}
                clients={clients}
                agreements={agreements}
                quotations={quotations}
                invoices={effectiveInvoices}
                services={services}
                staffUsers={staffUsers}
                currentUserEmail={authSession?.email}
                canViewAllClients={workspaceCtx.role !== 'STAFF'}
                defaultClientScope={workspaceCtx.role === 'ADMIN' ? 'all' : 'mine'}
                onNavigate={setActivePage}
                onOpenDossier={openDossier}
                onOpenNewClient={() => setClientEditor({ open: true, client: null })}
                onOpenImportClients={() => setImportClientsOpen(true)}
                onBulkUpdateClients={(ids, patch) => {
                  setClients((prev) =>
                    prev.map((c) => (ids.includes(c.id) ? { ...c, ...patch } : c))
                  );
                  logAudit('Clients Bulk Updated', 'Admin & Backups', `${ids.length} client(s) updated in bulk`);
                }}
                onBulkDeleteClients={(ids) => {
                  setClients((prev) => {
                    const next = prev.filter((c) => !ids.includes(c.id));
                    if (ids.includes(selectedClientId) && next[0]) setSelectedClientId(next[0].id);
                    return next;
                  });
                  logAudit('Clients Bulk Removed', 'Admin & Backups', `${ids.length} client(s) removed in bulk`);
                }}
                onEditClient={(c) => setClientEditor({ open: true, client: c })}
                onOpenAddModal={setAddModalType}
                onDeleteClient={(id) => {
                  const removed = clients.find((c) => c.id === id);
                  setClients((prev) => {
                    const next = prev.filter((c) => c.id !== id);
                    if (selectedClientId === id && next[0]) {
                      setSelectedClientId(next[0].id);
                    }
                    return next;
                  });
                  if (removed) logAudit('Client Removed', 'Admin & Backups', `Deleted ${removed.companyName}`);
                }}
                onDeleteAgreement={(id) => setAgreements((prev) => prev.filter((a) => a.id !== id))}
                onUpdateAgreementStatus={(id, status) =>
                  setAgreements((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)))
                }
                onDeleteQuotation={(id) => setQuotations((prev) => prev.filter((q) => q.id !== id))}
                onUpdateQuotationStatus={(id, status) =>
                  setQuotations((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)))
                }
                onConvertQuotationToInvoice={(q) => {
                  const matchedClient = clients.find((c) => c.companyName === q.clientName) ?? clients[0];
                  const dueISO = addDaysISO(todayISO(), 10);
                  const dueFormatted = formatDisplayDate(dueISO);
                  const inv: Invoice = {
                    id: `inv-${Date.now()}`,
                    invoiceNo: nextInvoiceNo,
                    clientId: matchedClient?.id ?? 'cl-1',
                    clientName: q.clientName,
                    issueDate: todayISO(),
                    dueDate: dueFormatted,
                    total: q.total,
                    paid: 0,
                    status: computeInvoiceStatus(q.total, 0, dueFormatted),
                    serviceName: `${q.code} · ${q.title}`,
                  };
                  if (saveInvoices([inv, ...invoices])) {
                    setQuotations((prev) => prev.map((x) => (x.id === q.id ? { ...x, status: 'Accepted' } : x)));
                    logAudit('Quotation Converted', 'Admin & Backups', `Converted ${q.code} to ${inv.invoiceNo}`);
                    showFeedback(`Converted ${q.code} -> ${inv.invoiceNo}`);
                    setActivePage('invoices');
                  }
                }}
                onRecordPayment={(id, amount) => {
                  const target = invoices.find((i) => i.id === id);
                  setInvoices((prev) =>
                    prev.map((inv) => {
                      if (inv.id !== id) return inv;
                      const paid = inv.paid + amount;
                      return {
                        ...inv,
                        paid,
                        status: computeInvoiceStatus(inv.total, paid, inv.dueDate),
                      };
                    })
                  );
                  if (target) {
                    logAudit(
                      'Payment Recorded',
                      'Admin & Backups',
                      `Recorded ${amount.toLocaleString('en-US')} SAR for ${target.invoiceNo}`
                    );
                  }
                }}
                onDeleteInvoice={(id) => setInvoices((prev) => prev.filter((i) => i.id !== id))}
                onPrintInvoice={setPrintInvoice}
                onDeleteService={(id) => setServices((prev) => prev.filter((s) => s.id !== id))}
                onUpdateService={(updated) =>
                  setServices((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
                }
                onResetServices={() => setServices(initialServices)}
              />
            )}

            {(activePage === 'saudization' || activePage === 'khedma') && (
              <ComplianceSecurityViews
                page={activePage}
                clients={clients}
                saudiEmployees={effectiveSaudi}
                khedmaSubs={effectiveKhedma}
                staffUsers={staffUsers}
                auditLogs={auditLogs}
                vendors={vendors}
                onUpdateVendors={setVendors}
                planPrices={planPrices}
                onUpdatePlanPrices={setPlanPrices}
                onOpenAddModal={setAddModalType}
                onDeleteSaudi={(id) => setSaudiEmployees((prev) => prev.filter((e) => e.id !== id))}
                onRenewKhedma={(id) =>
                  setKhedmaSubs((prev) =>
                    prev.map((s) => {
                      if (s.id !== id) return s;
                      const base = daysUntil(s.nextRenewal) < 0 ? todayISO() : s.nextRenewal;
                      const nextRenewal = addDaysISO(base, 30);
                      return {
                        ...s,
                        nextRenewal,
                        daysLeft: daysUntil(nextRenewal),
                        status: 'Valid',
                      };
                    })
                  )
                }
                onCancelKhedma={(id) =>
                  setKhedmaSubs((prev) =>
                    prev.map((s) => (s.id === id ? { ...s, status: 'Cancelled' } : s))
                  )
                }
                onDeleteKhedma={(id) => setKhedmaSubs((prev) => prev.filter((s) => s.id !== id))}
                onToggle2FA={(id) =>
                  setStaffUsers((prev) =>
                    prev.map((u) => (u.id === id ? { ...u, twoFA: !u.twoFA } : u))
                  )
                }
                onDownloadBackup={handleDownloadBackup}
                onImportBackup={handleImportBackup}
              />
            )}

            {activePage === 'staff-security' && (
              <AdminCenterView
                activeTab={adminTab}
                onChangeTab={setAdminTab}
                adminName={adminName}
                adminEmail={adminEmail}
                adminPhone={adminPhone}
                adminAvatar={adminAvatar}
                onUpdateAdminProfile={(name, email, phone) => {
                  setAdminName(name);
                  setAdminEmail(email);
                  setAdminPhone(phone);
                }}
                onUpdateAdminAvatar={setAdminAvatar}
                companySettings={companySettings}
                onUpdateCompanySettings={setCompanySettings}
                securitySettings={securitySettings}
                onUpdateSecuritySettings={setSecuritySettings}
                staffUsers={staffUsers}
                auditLogs={auditLogs}
                onLogAudit={logAudit}
                onOpenAddStaff={() => setAddModalType('staff')}
                onAddStaff={handleAddStaffMember}
                onUpdateStaff={handleUpdateStaffMember}
                onToggleStaffStatus={(id) => {
                  const target = staffUsers.find((u) => u.id === id);
                  const nextStatus = target?.status === 'Active' ? 'Suspended' : 'Active';
                  saveStaffUsers(
                    staffUsers.map((u) => (u.id === id ? { ...u, status: nextStatus } : u))
                  );
                  if (target && authSession?.provider === 'supabase') {
                    void syncWorkspaceMember(
                      workspaceCtx.workspaceOwnerId || authSession.id,
                      target.email,
                      target.role,
                      target.permissions,
                      nextStatus
                    );
                  }
                  if (target) {
                    logAudit('Staff Status Changed', 'Admin & Backups', `${target.fullName} set to ${nextStatus}`);
                  }
                }}
                onToggle2FA={(id) =>
                  setStaffUsers((prev) =>
                    prev.map((u) => (u.id === id ? { ...u, twoFA: !u.twoFA } : u))
                  )
                }
                onDownloadBackup={handleDownloadBackup}
                onImportBackup={handleImportBackup}
                workspaceCounts={{
                  clients: clients.length,
                  invoices: invoices.length,
                  agreements: agreements.length,
                  tasks: tasks.length + workItems.length,
                  staff: staffUsers.length,
                }}
              />
            )}
            {activePage === 'employee-tasks' && (
              <EmployeeTasksView
                items={workItems}
                clients={clients}
                staff={staffUsers}
                onAdd={(item) => setWorkItems((prev) => [{ ...item, id: `wk-${Date.now()}` }, ...prev])}
                onUpdate={(updated) =>
                  setWorkItems((prev) => prev.map((w) => (w.id === updated.id ? updated : w)))
                }
                onMove={(id, status) =>
                  setWorkItems((prev) =>
                    prev.map((w) =>
                      w.id === id
                        ? { ...w, status, completedAt: status === 'Done' ? todayISO() : undefined }
                        : w
                    )
                  )
                }
                onDelete={(id) => setWorkItems((prev) => prev.filter((w) => w.id !== id))}
                onAddStaff={handleAddStaffMember}
              />
            )}

            {activePage === 'settings' && (
              <SettingsView
                companySettings={companySettings}
                onUpdateCompanySettings={(next) => {
                  setCompanySettings(next);
                  logAudit(
                    'Settings Updated',
                    'Admin & Backups',
                    `VAT ${next.vatEnabled ? 'Enabled' : 'Disabled'} (${next.vatRate ?? 15}% · Show: ${next.showVatOnInvoice ? 'Yes' : 'No'})`
                  );
                }}
              />
            )}
          </WorkspacePage>
          </ChunkErrorBoundary>
        </main>
      </div>

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        clients={clients}
        invoices={effectiveInvoices}
        agreements={agreements}
        tasks={tasks}
        quotations={quotations}
        saudiEmployees={effectiveSaudi}
        khedmaSubs={effectiveKhedma}
        onNavigate={setActivePage}
        onOpenDossier={openDossier}
      />

      {feedback && (
        <div className="pointer-events-none fixed bottom-5 end-4 z-[70] max-w-[calc(100vw-2rem)] sm:end-6">
          <WorkspaceFeedback key={feedback.id} message={feedback.message} error={feedback.error} />
        </div>
      )}

      <AddRecordModal
        type={addModalType === 'staff' ? null : addModalType}
        clients={clients}
        services={services}
        planPrices={planPrices}
        defaultInvoiceNo={nextInvoiceNo}
        saveError={saveError}
        onClose={() => setAddModalType(null)}
        onSave={handleSaveModal}
      />

      {addModalType === 'staff' && (
        <AddEmployeeModal
          existingStaff={staffUsers}
          onClose={() => setAddModalType(null)}
          onSave={(payload) => {
            handleAddStaffMember(payload);
            setAddModalType(null);
          }}
        />
      )}

      <InvoicePrintModal
        open={Boolean(printInvoice)}
        invoice={printInvoice}
        client={clients.find((c) => c.id === printInvoice?.clientId)}
        companySettings={companySettings}
        onClose={() => setPrintInvoice(null)}
      />

      <ClientImportModal
        open={importClientsOpen}
        existingClients={clients}
        staffUsers={staffUsers}
        onClose={() => setImportClientsOpen(false)}
        onImport={(imported) => {
          setClients((prev) => [...prev, ...imported]);
          logAudit('Clients Imported', 'Admin & Backups', `${imported.length} client(s) imported from CSV`);
          showFeedback(`${imported.length} client(s) imported`);
        }}
      />

      <ClientEditorModal
        open={clientEditor.open}
        client={clientEditor.client}
        nextClientCode={nextSequentialCode('KHD-', clients.map((c) => c.clientCode), 101, 4)}
        staffUsers={staffUsers}
        allClients={clients}
        currentUserEmail={authSession?.email}
        currentUserName={authSession?.fullName}
        onClose={() => setClientEditor({ open: false, client: null })}
        onSave={(data, existingId) => {
          if (existingId) {
            const next = clients.map((c) =>
              c.id === existingId ? { ...c, ...data } : c
            );
            const saved = saveClients(next);
            if (saved) {
              logAudit('Client Updated', 'Admin & Backups', `Updated profile & files for ${data.companyName}`);
              showFeedback(lang === 'ar' ? 'تم تحديث بيانات العميل' : `Updated ${data.companyName}`);
            }
            return saved;
          }
          const code = nextSequentialCode('KHD-', clients.map((c) => c.clientCode), 101, 4);
          const created: Client = {
            ...data,
            id: `cl-${Date.now()}`,
            clientCode: code,
            createdAt: todayISO(),
          };
          const saved = saveClients([created, ...clients]);
          if (saved) {
            setSelectedClientId(created.id);
            logAudit('Client Created', 'Admin & Backups', `Added ${code} · ${created.companyName}`);
            showFeedback(lang === 'ar' ? 'تمت إضافة العميل' : `Added ${created.companyName}`);
          }
          return saved;
        }}
      />
    </div>
  );
}

export default App;
