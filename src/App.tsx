import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ClientDossierView } from './components/ClientDossierView';
import { ClientTasksView } from './components/ClientTasksView';
import { OperationsViews } from './components/OperationsViews';
import { ComplianceSecurityViews } from './components/ComplianceSecurityViews';
import { AdminCenterView } from './components/AdminCenterView';
import { TeamGrowthViews } from './components/TeamGrowthViews';
import { QuickSearchModal } from './components/QuickSearchModal';
import { TransparentLogo } from './components/TransparentLogo';
import { AddModalType, AddRecordModal } from './components/AddRecordModal';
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
  ClientTask,
  Invoice,
  KhedmaSubscription,
  Language,
  PageId,
  Quotation,
  SaudiEmployee,
  ServiceCatalogItem,
  StaffUser,
  TaskPlatform,
  WorkItem,
} from './types/crm';

function usePersistedState<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [key, state]);
  return [state, setState];
}

export function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [adminTab, setAdminTab] = useState<AdminTab>('profile');
  const [adminName, setAdminName] = useState('KH Rahul');
  const [adminEmail, setAdminEmail] = useState('admin@khdream.sa');
  const [lang, setLang] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [addModalType, setAddModalType] = useState<AddModalType>(null);

  const [clients, setClients] = usePersistedState<Client[]>('kh_crm_clients', initialClients);
  const [selectedClientId, setSelectedClientId] = useState<string>(() => clients[0]?.id ?? initialClients[0].id);
  const [agreements, setAgreements] = usePersistedState<Agreement[]>('kh_crm_agreements', initialAgreements);
  const [quotations, setQuotations] = usePersistedState<Quotation[]>('kh_crm_quotations', initialQuotations);
  const [invoices, setInvoices] = usePersistedState<Invoice[]>('kh_crm_invoices', initialInvoices);
  const [services, setServices] = usePersistedState<ServiceCatalogItem[]>('kh_crm_services', initialServices);
  const [tasks, setTasks] = usePersistedState<ClientTask[]>('kh_crm_tasks', initialTasks);
  const [saudiEmployees, setSaudiEmployees] = usePersistedState<SaudiEmployee[]>('kh_crm_saudi', initialSaudiEmployees);
  const [khedmaSubs, setKhedmaSubs] = usePersistedState<KhedmaSubscription[]>('kh_crm_khedma', initialKhedmaSubscriptions);
  const [staffUsers, setStaffUsers] = usePersistedState<StaffUser[]>('kh_crm_staff', initialStaffUsers);
  const [auditLogs, setAuditLogs] = usePersistedState<AuditLogEntry[]>('kh_crm_audit', initialAuditLogs);
  const [workItems, setWorkItems] = usePersistedState<WorkItem[]>('kh_crm_work', []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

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

  const overdueCount = invoices.filter((i) => i.status === 'Overdue').length;

  const openDossier = (clientId: string) => {
    setSelectedClientId(clientId);
    setActivePage('client-dossier');
  };

  const handleSaveModal = (
    type: Exclude<AddModalType, null>,
    p: Record<string, string>
  ) => {
    const nowId = String(Date.now());
    if (type === 'client') {
      const newClient: Client = {
        id: `cl-${nowId}`,
        clientCode: `KHD-010${clients.length + 1}`,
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
        createdAt: '2026-12-05',
        portals: [],
        documents: [],
        members: [],
      };
      setClients((prev) => [newClient, ...prev]);
    } else if (type === 'agreement') {
      setAgreements((prev) => [
        {
          id: `ag-${nowId}`,
          code: `KHD-AGR-010${prev.length + 1}`,
          category: 'Khedma',
          tier: 'Standard',
          title: p.f1 || 'Service Agreement',
          clientName: p.f2 || clients[0]?.companyName || 'Kh Dream Company',
          date: '2026-12-05',
          value: Number(p.f3) || 1500,
          status: 'Active',
        },
        ...prev,
      ]);
    } else if (type === 'quotation') {
      setQuotations((prev) => [
        {
          id: `qt-${nowId}`,
          code: `KHD-QT-010${prev.length + 1}`,
          title: p.f1 || 'Formation Proposal',
          clientName: p.f2 || clients[0]?.companyName || 'Kh Dream Company',
          date: '2026-12-05',
          validUntil: '2026-12-20',
          total: Number(p.f3) || 2500,
          status: 'Sent',
        },
        ...prev,
      ]);
    } else if (type === 'invoice') {
      const targetClient = clients.find((c) => c.id === p.f2) ?? clients[0];
      const srv = services.find((s) => s.id === p.f3);
      setInvoices((prev) => [
        {
          id: `inv-${nowId}`,
          invoiceNo: p.f1 || `TMC10${prev.length + 1}`,
          clientId: targetClient?.id ?? 'cl-1',
          clientName: targetClient?.companyName ?? 'Kh Dream Company',
          issueDate: '2026-12-05',
          dueDate: '15 Dec 2026',
          total: Number(p.f4) || srv?.defaultPrice || 1000,
          paid: 0,
          status: 'Unpaid',
          serviceName: srv?.name,
        },
        ...prev,
      ]);
    } else if (type === 'service') {
      setServices((prev) => [
        ...prev,
        {
          id: `srv-${nowId}`,
          code: `SRV-00${prev.length + 1}`,
          name: p.f1 || 'Custom PRO Service',
          category: (['Formation', 'Renewal', 'Government', 'Khedma', 'Saudization'].includes(p.f2)
            ? p.f2
            : 'Other') as ServiceCatalogItem['category'],
          defaultPrice: Number(p.f3) || 750,
        },
      ]);
    } else if (type === 'task') {
      setTasks((prev) => [
        {
          id: `tk-${nowId}`,
          title: p.f1 || 'New Operational Task',
          clientId: clients[0]?.id ?? 'cl-1',
          clientName: p.f2 || clients[0]?.companyName || 'Kh Dream Company',
          platform: (p.f3 as TaskPlatform) || 'MISA',
          assignee: 'KH Rahul',
          dueDate: '2026-12-12',
          priority: 'High',
          status: 'New',
        },
        ...prev,
      ]);
    } else if (type === 'saudi') {
      setSaudiEmployees((prev) => [
        {
          id: `sa-${nowId}`,
          name: p.f1 || 'Saudi Employee',
          nationalId: p.f2 || '1088001122',
          mobile: '+966 50 111 2233',
          clientName: p.f3 || clients[0]?.companyName || 'Kh Dream Company',
          vendor: 'Direct',
          startDate: '2026-12-05',
          renewalDate: '2027-12-05',
          salary: 4000,
          status: 'Valid',
        },
        ...prev,
      ]);
    } else if (type === 'khedma') {
      const plan = p.f2 === 'Premium' || p.f2 === 'Standard' ? p.f2 : 'Basic';
      setKhedmaSubs((prev) => [
        {
          id: `kh-${nowId}`,
          clientId: clients[0]?.id ?? 'cl-1',
          clientCode: `KHD-010${prev.length + 1}`,
          clientName: p.f1 || 'Kh Dream Company',
          contact: '+966 50 482 9102',
          plan,
          monthlyFee: Number(p.f3) || (plan === 'Premium' ? 1500 : plan === 'Standard' ? 950 : 500),
          startDate: '2026-12-05',
          nextRenewal: '2027-01-05',
          daysLeft: 30,
          status: 'Valid',
        },
        ...prev,
      ]);
    } else if (type === 'staff') {
      setStaffUsers((prev) => [
        ...prev,
        {
          id: `st-${nowId}`,
          fullName: p.f1 || 'Staff Member',
          username: p.f2 || 'staff.user',
          email: p.f3 || 'staff@khdream.sa',
          role: 'STAFF',
          permissions: ['Tasks', 'Documents'],
          twoFA: true,
          status: 'Active',
          lastLogin: 'Just now',
        },
      ]);
    }
  };

  const handleDownloadBackup = () => {
    const payload = JSON.stringify(
      { clients, agreements, quotations, invoices, services, tasks, saudiEmployees, khedmaSubs, staffUsers },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kh-dream-crm-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: 'Just now',
        event: 'Full JSON Backup Downloaded',
        category: 'Admin & Backups',
        user: 'kh.admin',
        ipCountry: 'Riyadh, SA',
        details: 'Exported complete workspace state',
      },
      ...prev,
    ]);
  };

  return (
    <div className="flex min-h-screen">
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
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          lang={lang}
          onToggleLang={setLang}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenAdminTab={(tab) => {
            setAdminTab(tab);
            setActivePage('staff-security');
          }}
          onOpenMobile={() => setMobileOpen(true)}
          adminName={adminName}
          adminEmail={adminEmail}
        />

        {/* Centered theme-matched logo watermark behind main workspace */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center pt-[66px] select-none lg:ps-[210px]"
        >
          <TransparentLogo
            src="./kh-logo.jpg"
            alt=""
            className="workspace-watermark w-[min(420px,55vw)] h-auto object-contain"
          />
        </div>

        <main className="relative z-10 mx-auto w-full max-w-[1450px] flex-1 px-4 pt-6 pb-12 sm:px-7">
          {activePage === 'dashboard' && (
            <DashboardView
              lang={lang}
              clients={clients}
              agreements={agreements}
              quotations={quotations}
              invoices={invoices}
              tasks={tasks}
              onNavigate={setActivePage}
              onOpenAddModal={setAddModalType}
            />
          )}

          {activePage === 'client-dossier' && (
            <ClientDossierView
              clients={clients}
              selectedClientId={selectedClientId}
              onSelectClient={setSelectedClientId}
              invoices={invoices}
              tasks={tasks}
              saudiEmployees={saudiEmployees}
              onUpdateClient={(updated) =>
                setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
              }
            />
          )}

          {activePage === 'client-tasks' && (
            <ClientTasksView
              tasks={tasks}
              clients={clients}
              onAddTask={(tk) => setTasks((prev) => [{ ...tk, id: `tk-${Date.now()}` }, ...prev])}
              onUpdateStatus={(id, status) =>
                setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)))
              }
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
              invoices={invoices}
              services={services}
              onNavigate={setActivePage}
              onOpenDossier={openDossier}
              onOpenAddModal={setAddModalType}
              onDeleteClient={(id) => setClients((prev) => prev.filter((c) => c.id !== id))}
              onDeleteAgreement={(id) => setAgreements((prev) => prev.filter((a) => a.id !== id))}
              onRecordPayment={(id, amount) =>
                setInvoices((prev) =>
                  prev.map((inv) => {
                    if (inv.id !== id) return inv;
                    const paid = inv.paid + amount;
                    return {
                      ...inv,
                      paid,
                      status: paid >= inv.total ? 'Paid' : 'Partial',
                    };
                  })
                )
              }
              onDeleteInvoice={(id) => setInvoices((prev) => prev.filter((i) => i.id !== id))}
              onDeleteService={(id) => setServices((prev) => prev.filter((s) => s.id !== id))}
              onResetServices={() => setServices(initialServices)}
            />
          )}

          {(activePage === 'saudization' || activePage === 'khedma') && (
            <ComplianceSecurityViews
              page={activePage}
              clients={clients}
              saudiEmployees={saudiEmployees}
              khedmaSubs={khedmaSubs}
              staffUsers={staffUsers}
              auditLogs={auditLogs}
              onOpenAddModal={setAddModalType}
              onDeleteSaudi={(id) => setSaudiEmployees((prev) => prev.filter((e) => e.id !== id))}
              onRenewKhedma={(id) =>
                setKhedmaSubs((prev) =>
                  prev.map((s) =>
                    s.id === id ? { ...s, daysLeft: s.daysLeft + 30, status: 'Valid' } : s
                  )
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
              onImportBackup={(raw) => {
                try {
                  const data = JSON.parse(raw);
                  if (Array.isArray(data.clients)) setClients(data.clients);
                  if (Array.isArray(data.invoices)) setInvoices(data.invoices);
                  if (Array.isArray(data.tasks)) setTasks(data.tasks);
                  alert('Backup restored successfully.');
                } catch {
                  alert('Invalid JSON backup file.');
                }
              }}
            />
          )}

          {activePage === 'staff-security' && (
            <AdminCenterView
              activeTab={adminTab}
              onChangeTab={setAdminTab}
              adminName={adminName}
              adminEmail={adminEmail}
              onUpdateAdminProfile={(name, email) => {
                setAdminName(name);
                setAdminEmail(email);
              }}
              staffUsers={staffUsers}
              auditLogs={auditLogs}
              onOpenAddStaff={() => setAddModalType('staff')}
              onToggle2FA={(id) =>
                setStaffUsers((prev) =>
                  prev.map((u) => (u.id === id ? { ...u, twoFA: !u.twoFA } : u))
                )
              }
              onDownloadBackup={handleDownloadBackup}
              onImportBackup={(raw) => {
                try {
                  const data = JSON.parse(raw);
                  if (Array.isArray(data.clients)) setClients(data.clients);
                  if (Array.isArray(data.invoices)) setInvoices(data.invoices);
                  if (Array.isArray(data.tasks)) setTasks(data.tasks);
                  alert('Backup restored successfully.');
                } catch {
                  alert('Invalid JSON backup file.');
                }
              }}
            />
          )}
          {activePage === 'employee-tasks' && (
            <TeamGrowthViews
              module="employee-tasks"
              items={workItems}
              clients={clients}
              staff={staffUsers}
              onAdd={(item) => setWorkItems((prev) => [{ ...item, id: `wk-${Date.now()}` }, ...prev])}
              onMove={(id, status) =>
                setWorkItems((prev) => prev.map((w) => (w.id === id ? { ...w, status } : w)))
              }
              onDelete={(id) => setWorkItems((prev) => prev.filter((w) => w.id !== id))}
            />
          )}
        </main>
      </div>

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        clients={clients}
        invoices={invoices}
        onNavigate={setActivePage}
      />

      <AddRecordModal
        type={addModalType}
        clients={clients}
        services={services}
        onClose={() => setAddModalType(null)}
        onSave={handleSaveModal}
      />
    </div>
  );
}

export default App;
