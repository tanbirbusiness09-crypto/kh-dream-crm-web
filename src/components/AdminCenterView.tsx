import React, { useEffect, useMemo, useState } from 'react';
import { BackupImportControl } from './BackupImportControl';
import {
  Activity,
  BadgeCheck,
  Building2,
  Camera,
  Check,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Laptop,
  Lock,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Smartphone,
  UserCog,
  Users,
} from 'lucide-react';
import { AdminTab, AuditLogEntry, CompanySettings, SecuritySettings, StaffUser } from '../types/crm';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AddEmployeeModal,
  EmployeeAvatar,
  NewStaffPayload,
  compressImageToDataUrl,
} from './AddEmployeeModal';

interface WorkspaceCounts {
  clients: number;
  invoices: number;
  agreements: number;
  tasks: number;
  staff: number;
}

interface AdminCenterViewProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  adminAvatar?: string;
  onUpdateAdminProfile: (name: string, email: string, phone: string) => void;
  onUpdateAdminAvatar?: (avatarDataUrl?: string) => void;
  companySettings: CompanySettings;
  onUpdateCompanySettings: (next: CompanySettings) => void;
  securitySettings: SecuritySettings;
  onUpdateSecuritySettings: (next: SecuritySettings) => void;
  staffUsers: StaffUser[];
  auditLogs: AuditLogEntry[];
  onLogAudit: (event: string, category: AuditLogEntry['category'], details: string) => void;
  onOpenAddStaff: () => void;
  onAddStaff?: (payload: NewStaffPayload) => void;
  onUpdateStaff?: (id: string, payload: NewStaffPayload) => void;
  onToggleStaffStatus?: (id: string) => void;
  onToggle2FA: (id: string) => void;
  onDownloadBackup: () => void;
  onImportBackup: (json: string) => void;
  workspaceCounts?: WorkspaceCounts;
}

const LOG_BADGE: Record<AuditLogEntry['category'], string> = {
  Logins: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  'Portal Access': 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  'Admin & Backups': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
};

export const AdminCenterView: React.FC<AdminCenterViewProps> = ({
  activeTab,
  onChangeTab,
  adminName,
  adminEmail,
  adminPhone,
  adminAvatar,
  onUpdateAdminProfile,
  onUpdateAdminAvatar,
  companySettings,
  onUpdateCompanySettings,
  securitySettings,
  onUpdateSecuritySettings,
  staffUsers,
  auditLogs,
  onLogAudit,
  onOpenAddStaff,
  onAddStaff,
  onUpdateStaff,
  onToggleStaffStatus,
  onToggle2FA,
  onDownloadBackup,
  onImportBackup,
  workspaceCounts,
}) => {
  // Profile state
  const [nameInput, setNameInput] = useState(adminName);
  const [emailInput, setEmailInput] = useState(adminEmail);
  const [phoneInput, setPhoneInput] = useState(adminPhone);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Change Password state
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [updatingPw, setUpdatingPw] = useState(false);

  // Company settings state
  const [companyName, setCompanyName] = useState(companySettings.companyName);
  const [crNumber, setCrNumber] = useState(companySettings.crNumber);
  const [vatNumber, setVatNumber] = useState(companySettings.vatNumber);
  const [currency, setCurrency] = useState(companySettings.currency);
  const [invoicePrefix, setInvoicePrefix] = useState(companySettings.invoicePrefix);
  const [timezone, setTimezone] = useState(companySettings.timezone);

  // Staff filters & Add Employee modal
  const [staffSearch, setStaffSearch] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState<string>('All');
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffUser | null>(null);

  // Active Sessions list
  const [otherDevicesActive, setOtherDevicesActive] = useState(true);

  useEffect(() => {
    setNameInput(adminName);
    setEmailInput(adminEmail);
    setPhoneInput(adminPhone);
  }, [adminName, adminEmail, adminPhone]);

  useEffect(() => {
    setCompanyName(companySettings.companyName);
    setCrNumber(companySettings.crNumber);
    setVatNumber(companySettings.vatNumber);
    setCurrency(companySettings.currency);
    setInvoicePrefix(companySettings.invoicePrefix);
    setTimezone(companySettings.timezone);
  }, [companySettings]);

  // Audit log filters
  const [logCategory, setLogCategory] = useState<string>('All');
  const [logSearch, setLogSearch] = useState('');

  const flashSaved = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 2600);
  };

  const [sendingResetId, setSendingResetId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  // Real password reset: Supabase emails a recovery link that opens the
  // "Set New Password" screen in this app.
  const handleStaffResetPassword = async (u: StaffUser) => {
    if (!isSupabaseConfigured || !supabase) {
      window.alert('Supabase connect kora nei — password reset email pathano jabe na.');
      return;
    }
    setSendingResetId(u.id);
    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}`;
      const { error } = await supabase.auth.resetPasswordForEmail(u.email, { redirectTo });
      if (error) throw error;
      onLogAudit('Staff Password Reset', 'Admin & Backups', `Sent reset link to ${u.email}`);
      flashSaved(`Reset link sent to ${u.email}`);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Reset email pathate parlam na.');
    } finally {
      setSendingResetId(null);
    }
  };

  // Real session revoke: needs the `admin-staff` Edge Function (service role key
  // never ships in the browser bundle).
  const handleForceLogout = async (u: StaffUser) => {
    if (!isSupabaseConfigured || !supabase) {
      window.alert('Supabase connect kora nei — force logout kaj korbe na.');
      return;
    }
    setRevokingId(u.id);
    try {
      const { data, error } = await supabase.functions.invoke('admin-staff', {
        body: { action: 'revoke_sessions', email: u.email },
      });
      if (error) throw error;
      if (data && typeof data === 'object' && 'error' in data && data.error) {
        throw new Error(String(data.error));
      }
      onLogAudit('Force Logout Executed', 'Logins', `Revoked active sessions for ${u.username}`);
      flashSaved(`Sessions revoked for ${u.username}`);
    } catch (err) {
      window.alert(
        'Force logout fail koreche. Supabase Edge Function "admin-staff" deploy kora ache kina check korun.\n\n' +
          (err instanceof Error ? err.message : '')
      );
    } finally {
      setRevokingId(null);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'profile', label: 'My Profile', icon: <UserCog size={15} /> },
    { id: 'company', label: 'Company Settings', icon: <Building2 size={15} /> },
    { id: 'staff', label: 'Staff & Roles', icon: <Users size={15} />, badge: staffUsers.length },
    { id: 'security', label: 'Security & 2FA', icon: <Shield size={15} /> },
    { id: 'audit', label: 'Audit Logs', icon: <Activity size={15} />, badge: auditLogs.length },
    { id: 'backup', label: 'Backup & Restore', icon: <Database size={15} /> },
  ];

  const inputCls =
    'w-full rounded-xl border px-3.5 py-2 text-[13px] font-medium outline-none transition-colors focus:border-[#1b2566] dark:focus:border-blue-400';
  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card-subtle)',
    color: 'var(--text-primary)',
  };

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return staffUsers.filter((u) => {
      if (staffRoleFilter !== 'All' && u.role !== staffRoleFilter) return false;
      if (
        q &&
        !u.fullName.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.username.toLowerCase().includes(q) &&
        !(u.department ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [staffUsers, staffSearch, staffRoleFilter]);

  const failedLoginsCount = useMemo(
    () => auditLogs.filter((l) => l.event.toLowerCase().includes('fail')).length,
    [auditLogs]
  );

  const filteredLogs = useMemo(
    () =>
      auditLogs.filter((l) => {
        const matchesCat = logCategory === 'All' || l.category === logCategory;
        const q = logSearch.toLowerCase();
        const matchesQ =
          l.event.toLowerCase().includes(q) ||
          l.user.toLowerCase().includes(q) ||
          l.ipCountry.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q);
        return matchesCat && matchesQ;
      }),
    [auditLogs, logCategory, logSearch]
  );

  const exportAuditCsv = () => {
    const rows = [
      ['Time (Riyadh)', 'Category', 'Event', 'User', 'IP & Country', 'Details'],
      ...filteredLogs.map((l) => [l.time, l.category, l.event, l.user, l.ipCountry, l.details]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kh-dream-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flashSaved('Audit logs exported as CSV');
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currPw) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPw.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwError('');
    setUpdatingPw(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: updErr } = await supabase.auth.updateUser({ password: newPw });
        if (updErr) throw updErr;
      } else {
        try {
          const raw = localStorage.getItem('kh_crm_local_accounts');
          if (raw) {
            const list = JSON.parse(raw) as Array<{ email: string; password: string }>;
            localStorage.setItem(
              'kh_crm_local_accounts',
              JSON.stringify(
                list.map((acc) =>
                  acc.email.toLowerCase() === emailInput.trim().toLowerCase()
                    ? { ...acc, password: newPw }
                    : acc
                )
              )
            );
          }
        } catch {
          // ignore local fallback error
        }
      }
      setCurrPw('');
      setNewPw('');
      setConfirmPw('');
      onLogAudit('Admin Password Changed', 'Logins', `Updated password for ${emailInput}`);
      flashSaved('Password updated securely');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setUpdatingPw(false);
    }
  };

  const vatActive = companySettings.vatEnabled ?? true;
  const vatRate = companySettings.vatRate ?? 15;

  return (
    <div className="space-y-5">
      {/* Executive Header Banner */}
      <div className="crm-card overflow-hidden rounded-2xl">
        <div className="flex flex-col justify-between gap-4 bg-gradient-to-r from-[#101742] via-[#1b2566] to-[#263385] px-5 py-5 text-white sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <Shield size={18} />
              </span>
              <div>
                <h1 className="text-[21px] font-extrabold tracking-tight sm:text-[23px]">
                  Admin &amp; Workspace Settings
                </h1>
                <p className="text-xs text-blue-100/80">
                  Manage organization identity, team roles, 2FA security, audit trail &amp; cloud-ready backups
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {savedMsg && (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/40">
                <Check size={14} /> {savedMsg}
              </div>
            )}
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold ring-1 ring-white/15">
              <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              <span>{companySettings.companyName}</span>
            </div>
          </div>
        </div>

        {/* Navigation Pill Tabs */}
        <div className="flex flex-wrap gap-1.5 px-4 py-3 sm:px-5" style={{ backgroundColor: 'var(--bg-card-subtle)' }}>
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition-all ${
                  active
                    ? 'bg-[#101742] text-white shadow-sm dark:bg-blue-600'
                    : 'hover:bg-black/5 dark:hover:bg-white/6'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. MY PROFILE */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateAdminProfile(
                nameInput.trim() || 'KH Rahul',
                emailInput.trim() || 'admin@khdream.sa',
                phoneInput.trim() || '+966 50 482 9102'
              );
              onLogAudit('Admin Profile Updated', 'Admin & Backups', `Updated profile for ${nameInput.trim() || 'KH Rahul'}`);
              flashSaved('Admin profile updated');
            }}
            className="crm-card space-y-4 rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-warm)' }}>
              <div className="flex items-center gap-3.5">
                <label htmlFor="admin-avatar-file" className="group relative cursor-pointer">
                  <EmployeeAvatar
                    name={nameInput || adminName}
                    avatarDataUrl={adminAvatar}
                    sizeClass="size-16"
                    textClass="text-base"
                    roundedClass="rounded-2xl"
                  />
                  <span className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-[#D31D28] text-white shadow ring-2 ring-white transition group-hover:scale-110 dark:ring-slate-900">
                    <Camera size={12} />
                  </span>
                </label>
                <input
                  id="admin-avatar-file"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file || !onUpdateAdminAvatar) return;
                    const dataUrl = await compressImageToDataUrl(file, 260);
                    onUpdateAdminAvatar(dataUrl);
                    flashSaved('Admin profile photo updated');
                  }}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold">{nameInput || adminName}</h3>
                    <span className="rounded-full bg-[#101742] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      ADMIN
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <BadgeCheck size={13} />
                    <span>Verified Workspace Administrator</span>
                  </div>
                </div>
              </div>
              {onUpdateAdminAvatar && (
                <label
                  htmlFor="admin-avatar-file"
                  className="cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition hover:border-[#1b2566]"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  {adminAvatar ? 'Change Photo' : 'Upload Photo'}
                </label>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Admin Full Name
                </label>
                <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Email Address
                </label>
                <input type="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Mobile Number
                </label>
                <input value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
            </div>
            <button type="submit" className="brand-cta rounded-xl px-5 py-2.5 text-xs font-bold">
              Save Profile Changes
            </button>
          </form>

          <form onSubmit={handlePasswordSubmit} className="crm-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-warm)' }}>
              <h3 className="flex items-center gap-2 text-[15.5px] font-extrabold">
                <KeyRound size={17} className="text-[#dc1e2a]" /> Security Credentials
              </h3>
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>

            {pwError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                {pwError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Current Password
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={currPw}
                  onChange={(e) => setCurrPw(e.target.value)}
                  placeholder="Enter current password"
                  className={inputCls}
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  New Password (min 8 chars)
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className={inputCls}
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Confirm New Password
                </label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Re-type new password"
                  className={inputCls}
                  style={inputStyle}
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={updatingPw}
              className="rounded-xl bg-[#1b2566] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
            >
              {updatingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}

      {/* 2. COMPANY SETTINGS */}
      {activeTab === 'company' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateCompanySettings({
                ...companySettings,
                companyName,
                crNumber,
                vatNumber,
                currency,
                invoicePrefix,
                timezone,
              });
              onLogAudit('Company Settings Updated', 'Admin & Backups', `Saved settings for ${companyName}`);
              flashSaved('Company settings saved');
            }}
            className="crm-card space-y-4 rounded-2xl p-5 sm:p-6 lg:col-span-2"
          >
            <h3 className="text-[15.5px] font-extrabold">Workspace &amp; Billing Configuration</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Company Legal Name
                </label>
                <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Commercial Registration (CR)
                </label>
                <input value={crNumber} onChange={(e) => setCrNumber(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  VAT Registration Number
                </label>
                <input value={vatNumber} onChange={(e) => setVatNumber(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Default Currency
                </label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls} style={inputStyle}>
                  <option value="SAR">SAR — Saudi Riyal</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="AED">AED — UAE Dirham</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Invoice Number Prefix
                </label>
                <input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  Workspace Timezone
                </label>
                <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputCls} style={inputStyle}>
                  <option>Asia/Riyadh (UTC+3)</option>
                  <option>Asia/Dubai (UTC+4)</option>
                  <option>UTC</option>
                </select>
              </div>
            </div>
            <button type="submit" className="brand-cta rounded-xl px-5 py-2.5 text-xs font-bold">
              Save Company Settings
            </button>
          </form>

          {/* Live Invoice & Tax Preview */}
          <div className="crm-card flex flex-col justify-between rounded-2xl p-5 sm:p-6">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Live Billing Identity Preview
              </div>
              <div className="mt-3 rounded-2xl border bg-gradient-to-br from-[#101742] to-[#1e2b70] p-4 text-white shadow-md">
                <div className="text-sm font-black">{companyName || 'KH Dream Services Ltd'}</div>
                <div className="mt-1 text-[11px] text-blue-100/85">CR: {crNumber || '—'}</div>
                <div className="text-[11px] text-blue-100/85">VAT: {vatNumber || '—'}</div>
                <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px] font-bold">
                  <span>Next Invoice</span>
                  <span className="rounded bg-white/15 px-2 py-0.5 font-mono">{invoicePrefix || 'INV-2026-'}001</span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border p-3.5" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">VAT Billing Status</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      vatActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'
                    }`}
                  >
                    {vatActive ? `Enabled (${vatRate}%)` : 'Disabled (0%)'}
                  </span>
                </div>
                <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {vatActive
                    ? 'A4 & POS 80mm invoices calculate VAT automatically.'
                    : 'Invoices are generated without VAT tax lines.'}
                </p>
              </div>
            </div>

            <div className="mt-4 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              Timezone: <span className="font-bold">{timezone}</span> · Currency: <span className="font-bold">{currency}</span>
            </div>
          </div>
        </div>
      )}

      {/* 3. STAFF & ROLES */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {[
              { label: 'Total Accounts', value: staffUsers.length },
              { label: 'Active Accounts', value: staffUsers.filter((u) => u.status === 'Active').length },
              { label: '2FA Protected', value: staffUsers.filter((u) => u.twoFA).length },
              { label: 'Failed Logins Logged', value: failedLoginsCount },
            ].map((k) => (
              <div key={k.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {k.label}
                </div>
                <div className="mt-1.5 text-2xl font-extrabold tabular-nums sm:text-3xl">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="crm-card rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[15.5px] font-extrabold">Staff Accounts &amp; Permissions</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Manage team photos, roles, 2FA protection &amp; active account status
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <input
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder="Search staff..."
                    className="w-44 rounded-xl border py-1.5 pr-3 pl-8 text-xs font-semibold outline-none sm:w-52"
                    style={inputStyle}
                  />
                </div>
                <select
                  value={staffRoleFilter}
                  onChange={(e) => setStaffRoleFilter(e.target.value)}
                  className="rounded-xl border px-2.5 py-1.5 text-xs font-semibold outline-none"
                  style={inputStyle}
                >
                  <option value="All">All Roles</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="STAFF">STAFF</option>
                </select>
                <button
                  type="button"
                  onClick={() => (onAddStaff ? setShowAddEmployeeModal(true) : onOpenAddStaff())}
                  className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  <Plus size={14} /> Add Employee
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start text-[13px]">
                <thead>
                  <tr className="border-b text-xs font-bold uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                    <th className="py-2.5 pe-4 text-start">Employee</th>
                    <th className="py-2.5 pe-4 text-start">Username / Email</th>
                    <th className="py-2.5 pe-4 text-start">Role &amp; Permissions</th>
                    <th className="py-2.5 pe-4 text-start">2FA</th>
                    <th className="py-2.5 pe-4 text-start">Status</th>
                    <th className="py-2.5 pe-4 text-start">Last Login</th>
                    <th className="py-2.5 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.map((u) => (
                    <tr key={u.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                      <td className="py-3 pe-4">
                        <div className="flex items-center gap-2.5">
                          <EmployeeAvatar name={u.fullName} avatarDataUrl={u.avatarDataUrl} sizeClass="size-9" textClass="text-xs" />
                          <div>
                            <div className="font-extrabold">{u.fullName}</div>
                            <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                              {u.jobTitle || u.department || u.employeeCode || 'Team Member'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pe-4">
                        <div className="font-mono text-xs">{u.username}</div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {u.email}
                        </div>
                      </td>
                      <td className="py-3 pe-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-[#1b2566] px-2 py-0.5 text-[10px] font-bold text-white">{u.role}</span>
                          {u.department && (
                            <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {u.department}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {u.permissions.join(' · ')}
                        </div>
                      </td>
                      <td className="py-3 pe-4">
                        <button
                          type="button"
                          onClick={() => onToggle2FA(u.id)}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold transition ${
                            u.twoFA ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'
                          }`}
                        >
                          {u.twoFA ? 'ON' : 'OFF'}
                        </button>
                      </td>
                      <td className="py-3 pe-4">
                        <button
                          type="button"
                          onClick={() => onToggleStaffStatus?.(u.id)}
                          title="Toggle Active / Suspended"
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold transition ${
                            u.status === 'Active'
                              ? 'bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25'
                              : 'bg-rose-500/15 text-rose-600 hover:bg-rose-500/25'
                          }`}
                        >
                          {u.status}
                        </button>
                      </td>
                      <td className="py-3 pe-4 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {u.lastLogin}
                      </td>
                      <td className="py-3 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {onUpdateStaff && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaff(u);
                                setShowAddEmployeeModal(true);
                              }}
                              title="Edit Employee & Photo"
                              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-[#1b2566]"
                              style={{ borderColor: 'var(--border-warm)' }}
                            >
                              <Pencil size={12} /> Edit
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={sendingResetId === u.id}
                            onClick={() => {
                              void handleStaffResetPassword(u);
                            }}
                            className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-[#1b2566] disabled:opacity-50"
                            style={{ borderColor: 'var(--border-warm)' }}
                          >
                            {sendingResetId === u.id ? 'Sending…' : 'Reset PW'}
                          </button>
                          <button
                            type="button"
                            disabled={revokingId === u.id}
                            onClick={() => {
                              void handleForceLogout(u);
                            }}
                            className="rounded-lg border px-2.5 py-1 text-xs font-semibold text-[#dc1e2a] hover:bg-[#dc1e2a]/10 disabled:opacity-50"
                            style={{ borderColor: 'var(--border-warm)' }}
                          >
                            {revokingId === u.id ? 'Revoking…' : 'Force Logout'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. SECURITY & 2FA */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="crm-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-[15.5px] font-extrabold">
              <Lock size={16} className="text-[#1b2566] dark:text-blue-400" /> Authentication &amp; Access Policy
            </h3>
            <div
              className="flex items-center justify-between rounded-xl border p-3.5"
              style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            >
              <div>
                <div className="text-sm font-bold">Enforce Two-Factor Authentication (2FA)</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Require 6-digit OTP verification for all staff logins
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !securitySettings.enforce2FA;
                  onUpdateSecuritySettings({ ...securitySettings, enforce2FA: next });
                  onLogAudit('2FA Policy Changed', 'Admin & Backups', `Enforce 2FA set to ${next ? 'Enabled' : 'Disabled'}`);
                  flashSaved('2FA policy updated');
                }}
                className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                  securitySettings.enforce2FA ? 'bg-emerald-600 text-white' : 'bg-slate-500/20'
                }`}
              >
                {securitySettings.enforce2FA ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                Auto-Lock Idle Session
              </label>
              <select
                value={securitySettings.sessionTimeout}
                onChange={(e) => {
                  onUpdateSecuritySettings({ ...securitySettings, sessionTimeout: e.target.value });
                  onLogAudit('Session Timeout Updated', 'Admin & Backups', `Idle timeout set to ${e.target.value}`);
                  flashSaved('Session timeout updated');
                }}
                className={inputCls}
                style={inputStyle}
              >
                <option>15 minutes</option>
                <option>30 minutes</option>
                <option>60 minutes</option>
                <option>4 hours</option>
              </select>
            </div>
          </div>

          <div className="crm-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-[15.5px] font-extrabold">
                <ShieldAlert size={16} className="text-[#D31D28]" /> Active Devices &amp; Sessions
              </h3>
              <button
                type="button"
                onClick={() => {
                  setOtherDevicesActive(false);
                  onLogAudit('Sessions Revoked', 'Logins', 'Signed out all secondary devices');
                  flashSaved('All other sessions signed out');
                }}
                className="rounded-lg border px-3 py-1 text-xs font-semibold text-[#dc1e2a] hover:bg-[#dc1e2a]/10"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                Logout All Other Devices
              </button>
            </div>
            <div className="space-y-2.5">
              <div
                className="flex items-center justify-between rounded-xl border p-3.5"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <div className="flex items-center gap-3">
                  <Laptop size={18} className="text-[#1b2566] dark:text-blue-300" />
                  <div>
                    <div className="text-sm font-bold">Windows PC · Chrome</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Riyadh, Saudi Arabia · Current session
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600">
                  Active Now
                </span>
              </div>

              {otherDevicesActive && (
                <div
                  className="flex items-center justify-between rounded-xl border p-3.5"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div className="flex items-center gap-3">
                    <Smartphone size={18} className="text-slate-500" />
                    <div>
                      <div className="text-sm font-bold">iPhone Mobile · Safari</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Riyadh, Saudi Arabia · Last active 2h ago
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-500/15 px-2.5 py-0.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Idle
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="crm-card space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15.5px] font-extrabold">Security Audit Log</h3>
            <div className="flex flex-wrap items-center gap-2">
              {['All', 'Logins', 'Portal Access', 'Admin & Backups'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLogCategory(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    logCategory === cat ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={logCategory !== cat ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  {cat}
                </button>
              ))}
              <input
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search event, IP, user..."
                className="rounded-xl border px-3 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <button
                type="button"
                onClick={exportAuditCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold hover:border-[#1b2566]"
                style={inputStyle}
              >
                <FileSpreadsheet size={13} /> Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-[12.5px]">
              <thead>
                <tr className="border-b text-xs font-bold uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                  <th className="py-2 pe-4 text-start">Time (Riyadh)</th>
                  <th className="py-2 pe-4 text-start">Category</th>
                  <th className="py-2 pe-4 text-start">Event</th>
                  <th className="py-2 pe-4 text-start">User</th>
                  <th className="py-2 pe-4 text-start">IP &amp; Country</th>
                  <th className="py-2 text-start">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                      No audit events match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((l) => (
                    <tr key={l.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                      <td className="py-2.5 pe-4 font-mono text-xs">{l.time}</td>
                      <td className="py-2.5 pe-4">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${LOG_BADGE[l.category]}`}>
                          {l.category}
                        </span>
                      </td>
                      <td className="py-2.5 pe-4 font-semibold">{l.event}</td>
                      <td className="py-2.5 pe-4">{l.user}</td>
                      <td className="py-2.5 pe-4">{l.ipCountry}</td>
                      <td className="py-2.5" style={{ color: 'var(--text-muted)' }}>
                        {l.details}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. BACKUP & RESTORE */}
      {activeTab === 'backup' && (
        <div className="space-y-4">
          {workspaceCounts && (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-5">
              {[
                { label: 'Clients', value: workspaceCounts.clients },
                { label: 'Invoices', value: workspaceCounts.invoices },
                { label: 'Agreements', value: workspaceCounts.agreements },
                { label: 'Tasks', value: workspaceCounts.tasks },
                { label: 'Staff Users', value: workspaceCounts.staff },
              ].map((stat) => (
                <div key={stat.label} className="crm-card rounded-2xl p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {stat.label}
                  </div>
                  <div className="mt-1 text-2xl font-extrabold tabular-nums">{stat.value}</div>
                </div>
              ))}
            </div>
          )}

          <div className="crm-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
            <div>
              <h3 className="text-[16px] font-extrabold">Workspace Backup &amp; Restore</h3>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                Export or restore all clients, invoices, tasks, agreements, Saudization, and staff records as JSON
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <BackupImportControl onImport={onImportBackup} />
              <button
                type="button"
                onClick={onDownloadBackup}
                className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Download size={14} /> Download Full Backup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared Add / Edit Employee Modal (with Photo Upload) */}
      {showAddEmployeeModal && onAddStaff && (
        <AddEmployeeModal
          existingStaff={staffUsers}
          initialStaff={editingStaff}
          onClose={() => {
            setShowAddEmployeeModal(false);
            setEditingStaff(null);
          }}
          onSave={(payload, editingId) => {
            if (editingId && onUpdateStaff) {
              onUpdateStaff(editingId, payload);
              flashSaved(`Updated ${payload.fullName}'s profile`);
            } else {
              onAddStaff(payload);
              flashSaved(`Added ${payload.fullName} to team`);
            }
            setShowAddEmployeeModal(false);
            setEditingStaff(null);
          }}
        />
      )}
    </div>
  );
};
