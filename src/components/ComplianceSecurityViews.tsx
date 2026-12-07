import React, { useState } from 'react';
import { BackupImportControl } from './BackupImportControl';
import {
  Ban,
  Download,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import {
  AuditLogEntry,
  Client,
  KhedmaSubscription,
  PlanPricing,
  SaudiEmployee,
  StaffUser,
} from '../types/crm';

interface ComplianceSecurityViewsProps {
  page: 'saudization' | 'khedma' | 'staff-security';
  clients?: Client[];
  saudiEmployees: SaudiEmployee[];
  khedmaSubs: KhedmaSubscription[];
  staffUsers: StaffUser[];
  auditLogs: AuditLogEntry[];
  vendors: string[];
  onUpdateVendors: (next: string[]) => void;
  planPrices: PlanPricing;
  onUpdatePlanPrices: (next: PlanPricing) => void;
  onOpenAddModal: (type: 'saudi' | 'khedma' | 'staff') => void;
  onDeleteSaudi?: (id: string) => void;
  onRenewKhedma: (id: string) => void;
  onCancelKhedma?: (id: string) => void;
  onDeleteKhedma: (id: string) => void;
  onToggle2FA: (id: string) => void;
  onDownloadBackup: () => void;
  onImportBackup: (json: string) => void;
}

export const ComplianceSecurityViews: React.FC<ComplianceSecurityViewsProps> = ({
  page,
  clients = [],
  saudiEmployees,
  khedmaSubs,
  staffUsers,
  auditLogs,
  vendors,
  onUpdateVendors,
  planPrices,
  onUpdatePlanPrices,
  onOpenAddModal,
  onDeleteSaudi,
  onRenewKhedma,
  onCancelKhedma,
  onDeleteKhedma,
  onToggle2FA,
  onDownloadBackup,
  onImportBackup,
}) => {
  const [search, setSearch] = useState('');
  const [saudiStatus, setSaudiStatus] = useState<string>('All');
  const [saudiClientFilter, setSaudiClientFilter] = useState<string>('All');
  const [vendorsOpen, setVendorsOpen] = useState(false);
  const [newVendor, setNewVendor] = useState('');
  const [khedmaStatus, setKhedmaStatus] = useState<string>('All');
  const [planFilter, setPlanFilter] = useState<string>('All');
  const [plansOpen, setPlansOpen] = useState(false);
  const [logCategory, setLogCategory] = useState<string>('All');

  // 1. SAUDIZATION
  if (page === 'saudization') {
    const validCount = saudiEmployees.filter((e) => e.status === 'Valid').length;
    const nearCount = saudiEmployees.filter((e) => e.status === 'Near Renewal').length;
    const overdueCount = saudiEmployees.filter((e) => e.status === 'Overdue').length;

    const filtered = saudiEmployees.filter((e) => {
      const matchesSt = saudiStatus === 'All' || e.status === saudiStatus;
      const matchesCl = saudiClientFilter === 'All' || e.clientName === saudiClientFilter;
      const q = search.toLowerCase();
      const matchesQ =
        e.name.toLowerCase().includes(q) ||
        e.nationalId.includes(q) ||
        e.clientName.toLowerCase().includes(q);
      return matchesSt && matchesCl && matchesQ;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold">Saudization (Nitaqat)</h1>
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Saudi employee placements, GOSI/Qiwa validity & renewal tracking
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setVendorsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
            >
              <Settings size={14} /> Manage Vendors ({vendors.length})
            </button>
            <button
              onClick={() => onOpenAddModal('saudi')}
              className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Plus size={14} /> Add Saudi Employee
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            { label: 'Total Employees', value: saudiEmployees.length },
            { label: 'Valid / Active', value: validCount },
            { label: 'Near Renewal', value: nearCount },
            { label: 'Overdue', value: overdueCount },
          ].map((k) => (
            <div key={k.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
              <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
              <div className="mt-1.5 text-3xl font-extrabold tabular-nums">{k.value}</div>
            </div>
          ))}
        </div>

        <div className="crm-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Valid', 'Near Renewal', 'Overdue', 'Cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setSaudiStatus(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    saudiStatus === st ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={saudiStatus !== st ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={saudiClientFilter}
                onChange={(e) => setSaudiClientFilter(e.target.value)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <option value="All">All Clients</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.companyName}>{c.companyName}</option>
                ))}
              </select>
              <div
                className="flex min-w-[200px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <Search size={14} className="text-[#dc1e2a]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, National ID, company..."
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No Saudi employees recorded yet. Click "+ Add Saudi Employee" to add one.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((emp) => (
                <div
                  key={emp.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="font-bold">{emp.name} · ID {emp.nationalId}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {emp.clientName} · {emp.mobile} · Renewal: {emp.renewalDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600">
                      {emp.status}
                    </span>
                    {onDeleteSaudi && (
                      <button
                        onClick={() => onDeleteSaudi(emp.id)}
                        className="rounded-lg border p-1 text-red-500 hover:bg-red-500/10"
                        style={{ borderColor: 'var(--border-warm)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {vendorsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs" onClick={() => setVendorsOpen(false)}>
            <div onClick={(e) => e.stopPropagation()} className="crm-card w-full max-w-md space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold">Manage Saudization Vendors</h3>
                <button onClick={() => setVendorsOpen(false)} className="rounded p-1 hover:bg-black/5"><X size={16} /></button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newVendor.trim();
                  if (!trimmed) return;
                  if (!vendors.includes(trimmed)) {
                    onUpdateVendors([...vendors, trimmed]);
                  }
                  setNewVendor('');
                }}
                className="flex gap-2"
              >
                <input
                  value={newVendor}
                  onChange={(e) => setNewVendor(e.target.value)}
                  placeholder="Add vendor name..."
                  className="flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                />
                <button type="submit" className="brand-cta rounded-xl px-3.5 py-1.5 text-xs">Add</button>
              </form>
              <div className="space-y-2">
                {vendors.map((v) => (
                  <div key={v} className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                    <span>{v}</span>
                    <button onClick={() => onUpdateVendors(vendors.filter((x) => x !== v))} className="text-red-500 hover:opacity-75"><Trash2 size={13} /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. KHEDMA SERVICES
  if (page === 'khedma') {
    const activeSubs = khedmaSubs.filter((s) => s.status === 'Valid' || s.status === 'Due Soon');
    const mrr = activeSubs.reduce((sum, s) => sum + s.monthlyFee, 0);

    const filtered = khedmaSubs.filter((s) => {
      const matchesSt = khedmaStatus === 'All' || s.status === khedmaStatus;
      const matchesPlan = planFilter === 'All' || s.plan === planFilter;
      const q = search.toLowerCase();
      const matchesQ =
        s.clientName.toLowerCase().includes(q) || s.clientCode.toLowerCase().includes(q);
      return matchesSt && matchesPlan && matchesQ;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold">Khedma Services</h1>
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Monthly PRO retainer subscriptions, recurring billing & renewals
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setPlansOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
            >
              <Settings size={14} /> Edit Plans
            </button>
            <button
              onClick={() => onOpenAddModal('khedma')}
              className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Plus size={14} /> Add Subscription
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            { label: 'Active Subscriptions', value: activeSubs.length },
            { label: 'Monthly Recurring', value: `${mrr.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR` },
            { label: 'Due Soon', value: khedmaSubs.filter((s) => s.status === 'Due Soon').length },
            { label: 'Overdue', value: khedmaSubs.filter((s) => s.status === 'Overdue').length },
          ].map((k) => (
            <div key={k.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
              <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
              <div className="mt-1.5 text-2xl font-extrabold tabular-nums sm:text-3xl">{k.value}</div>
            </div>
          ))}
        </div>

        <div className="crm-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Valid', 'Due Soon', 'Overdue', 'Cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setKhedmaStatus(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    khedmaStatus === st ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={khedmaStatus !== st ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <option value="All">All Plans</option>
                <option value="Basic">Basic</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
              </select>
              <div
                className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <Search size={14} className="text-[#dc1e2a]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search records..."
                  className="bg-transparent outline-none"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-[13px]">
              <thead>
                <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                  <th className="py-2.5 pe-4 text-start">Client / Company</th>
                  <th className="py-2.5 pe-4 text-start">Plan</th>
                  <th className="py-2.5 pe-4 text-start">Monthly Fee</th>
                  <th className="py-2.5 pe-4 text-start">Start / Next Renewal</th>
                  <th className="py-2.5 pe-4 text-start">Status</th>
                  <th className="py-2.5 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sub) => (
                  <tr key={sub.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                    <td className="py-3 pe-4">
                      <div className="font-bold">{sub.clientName}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {sub.clientCode} · {sub.contact}
                      </div>
                    </td>
                    <td className="py-3 pe-4">
                      <span className="rounded-md bg-[#1b2566]/10 px-2 py-0.5 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                        {sub.plan}
                      </span>
                    </td>
                    <td className="py-3 pe-4 font-bold">{sub.monthlyFee.toFixed(2)} SAR /mo</td>
                    <td className="py-3 pe-4 text-xs">
                      <div>{sub.startDate}</div>
                      <div style={{ color: 'var(--text-muted)' }}>Next: {sub.nextRenewal}</div>
                    </td>
                    <td className="py-3 pe-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          sub.status === 'Cancelled'
                            ? 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                            : sub.status === 'Overdue'
                            ? 'bg-red-500/15 text-[#dc1e2a]'
                            : sub.status === 'Due Soon'
                            ? 'bg-amber-500/15 text-amber-600'
                            : 'bg-emerald-500/15 text-emerald-600'
                        }`}
                      >
                        {sub.status} · {sub.daysLeft < 0 ? `${Math.abs(sub.daysLeft)}d overdue` : `${sub.daysLeft}d left`}
                      </span>
                    </td>
                    <td className="py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onRenewKhedma(sub.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <RefreshCw size={12} /> Renew
                        </button>
                        {onCancelKhedma && sub.status !== 'Cancelled' && (
                          <button
                            onClick={() => onCancelKhedma(sub.id)}
                            className="rounded-lg border p-1.5 text-amber-600"
                            style={{ borderColor: 'var(--border-warm)' }}
                            title="Cancel subscription"
                          >
                            <Ban size={13} />
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteKhedma(sub.id)}
                          className="rounded-lg border p-1.5 text-red-500"
                          style={{ borderColor: 'var(--border-warm)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {plansOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs" onClick={() => setPlansOpen(false)}>
            <div onClick={(e) => e.stopPropagation()} className="crm-card w-full max-w-sm space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold">Edit Khedma Plan Pricing (SAR /mo)</h3>
                <button onClick={() => setPlansOpen(false)} className="rounded p-1 hover:bg-black/5"><X size={16} /></button>
              </div>
              {(['Basic', 'Standard', 'Premium'] as const).map((tier) => (
                <div key={tier} className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold">{tier} Plan</span>
                  <input
                    type="number"
                    value={planPrices[tier]}
                    onChange={(e) => onUpdatePlanPrices({ ...planPrices, [tier]: Number(e.target.value) || 0 })}
                    className="w-28 rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                    style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                  />
                </div>
              ))}
              <button onClick={() => setPlansOpen(false)} className="brand-cta w-full rounded-xl py-2 text-xs">
                Save Plan Fees
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. STAFF & SECURITY
  const filteredLogs = auditLogs.filter((l) => {
    const matchesCat = logCategory === 'All' || l.category === logCategory;
    const q = search.toLowerCase();
    const matchesQ =
      l.event.toLowerCase().includes(q) ||
      l.user.toLowerCase().includes(q) ||
      l.ipCountry.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold">Staff & Security</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Access control, 2FA protection, security audit logs & workspace JSON backup
          </p>
        </div>
        <button
          onClick={() => onOpenAddModal('staff')}
          className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
        >
          <Plus size={14} /> Add Staff User
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: 'Total Accounts', value: staffUsers.length },
          { label: 'Active Accounts', value: staffUsers.filter((u) => u.status === 'Active').length },
          { label: '2FA Protected', value: staffUsers.filter((u) => u.twoFA).length },
          { label: 'Failed Logins Logged', value: 0 },
        ].map((k) => (
          <div key={k.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
            <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
            <div className="mt-1.5 text-3xl font-extrabold tabular-nums">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Staff Accounts Table */}
      <div className="crm-card rounded-2xl p-5">
        <h3 className="mb-3 text-[15.5px] font-bold">Staff Accounts</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-[13px]">
            <thead>
              <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pe-4 text-start">Full Name</th>
                <th className="py-2.5 pe-4 text-start">Username / Email</th>
                <th className="py-2.5 pe-4 text-start">Role & Permissions</th>
                <th className="py-2.5 pe-4 text-start">2FA</th>
                <th className="py-2.5 pe-4 text-start">Status</th>
                <th className="py-2.5 text-end">Last Login</th>
              </tr>
            </thead>
            <tbody>
              {staffUsers.map((u) => (
                <tr key={u.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                  <td className="py-3 pe-4 font-bold">{u.fullName}</td>
                  <td className="py-3 pe-4">
                    <div className="font-mono text-xs">{u.username}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{u.email}</div>
                  </td>
                  <td className="py-3 pe-4">
                    <span className="rounded bg-[#1b2566] px-2 py-0.5 text-[10px] font-bold text-white">
                      {u.role}
                    </span>{' '}
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {u.permissions.join(' · ')}
                    </span>
                  </td>
                  <td className="py-3 pe-4">
                    <button
                      onClick={() => onToggle2FA(u.id)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        u.twoFA ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'
                      }`}
                    >
                      {u.twoFA ? 'ON' : 'OFF'}
                    </button>
                  </td>
                  <td className="py-3 pe-4">
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600">
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 text-end text-xs" style={{ color: 'var(--text-muted)' }}>
                    {u.lastLogin}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Audit Log */}
      <div className="crm-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[15.5px] font-bold">Security Audit Log</h3>
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Logins', 'Portal Access', 'Admin & Backups'].map((cat) => (
              <button
                key={cat}
                onClick={() => setLogCategory(cat)}
                className={`rounded-xl px-3 py-1 text-xs font-semibold ${
                  logCategory === cat ? 'bg-[#1b2566] text-white' : 'border'
                }`}
                style={logCategory !== cat ? { borderColor: 'var(--border-warm)' } : undefined}
              >
                {cat}
              </button>
            ))}
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event, IP, user..."
              className="rounded-xl border px-3 py-1 text-xs outline-none"
              style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-[12.5px]">
            <thead>
              <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                <th className="py-2 pe-4 text-start">Time (Riyadh)</th>
                <th className="py-2 pe-4 text-start">Event</th>
                <th className="py-2 pe-4 text-start">User</th>
                <th className="py-2 pe-4 text-start">IP & Country</th>
                <th className="py-2 text-start">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((l) => (
                <tr key={l.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                  <td className="py-2.5 pe-4 font-mono text-xs">{l.time}</td>
                  <td className="py-2.5 pe-4 font-semibold">{l.event}</td>
                  <td className="py-2.5 pe-4">{l.user}</td>
                  <td className="py-2.5 pe-4">{l.ipCountry}</td>
                  <td className="py-2.5" style={{ color: 'var(--text-muted)' }}>{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Workspace Backup & Restore */}
      <div className="crm-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <h3 className="text-[15.5px] font-bold">Workspace Backup & Restore</h3>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Export or restore all clients, invoices, tasks, agreements, and staff data as JSON
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <BackupImportControl onImport={onImportBackup} />
          <button
            onClick={onDownloadBackup}
            className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Download size={14} /> Download Full Backup
          </button>
        </div>
      </div>
    </div>
  );
};
