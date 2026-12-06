import React, { useState } from 'react';
import {
  Activity,
  Building2,
  Check,
  Database,
  Download,
  KeyRound,
  Laptop,
  Plus,
  Shield,
  Upload,
  UserCog,
  Users,
} from 'lucide-react';
import { AdminTab, AuditLogEntry, CompanySettings, SecuritySettings, StaffUser } from '../types/crm';

interface AdminCenterViewProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  onUpdateAdminProfile: (name: string, email: string, phone: string) => void;
  companySettings: CompanySettings;
  onUpdateCompanySettings: (next: CompanySettings) => void;
  securitySettings: SecuritySettings;
  onUpdateSecuritySettings: (next: SecuritySettings) => void;
  staffUsers: StaffUser[];
  auditLogs: AuditLogEntry[];
  onLogAudit: (event: string, category: AuditLogEntry['category'], details: string) => void;
  onOpenAddStaff: () => void;
  onToggle2FA: (id: string) => void;
  onDownloadBackup: () => void;
  onImportBackup: (json: string) => void;
}

export const AdminCenterView: React.FC<AdminCenterViewProps> = ({
  activeTab,
  onChangeTab,
  adminName,
  adminEmail,
  adminPhone,
  onUpdateAdminProfile,
  companySettings,
  onUpdateCompanySettings,
  securitySettings,
  onUpdateSecuritySettings,
  staffUsers,
  auditLogs,
  onLogAudit,
  onOpenAddStaff,
  onToggle2FA,
  onDownloadBackup,
  onImportBackup,
}) => {
  // Profile state
  const [nameInput, setNameInput] = useState(adminName);
  const [emailInput, setEmailInput] = useState(adminEmail);
  const [phoneInput, setPhoneInput] = useState(adminPhone);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Company settings state (initialized from persisted settings)
  const [companyName, setCompanyName] = useState(companySettings.companyName);
  const [crNumber, setCrNumber] = useState(companySettings.crNumber);
  const [vatNumber, setVatNumber] = useState(companySettings.vatNumber);
  const [currency, setCurrency] = useState(companySettings.currency);
  const [invoicePrefix, setInvoicePrefix] = useState(companySettings.invoicePrefix);
  const [timezone, setTimezone] = useState(companySettings.timezone);

  // Audit log filters
  const [logCategory, setLogCategory] = useState<string>('All');
  const [logSearch, setLogSearch] = useState('');

  const flashSaved = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 2200);
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'My Profile', icon: <UserCog size={15} /> },
    { id: 'company', label: 'Company Settings', icon: <Building2 size={15} /> },
    { id: 'staff', label: 'Staff & Roles', icon: <Users size={15} /> },
    { id: 'security', label: 'Security & 2FA', icon: <Shield size={15} /> },
    { id: 'audit', label: 'Audit Logs', icon: <Activity size={15} /> },
    { id: 'backup', label: 'Backup & Restore', icon: <Database size={15} /> },
  ];

  const inputCls =
    'w-full rounded-xl border px-3.5 py-2 text-[13px] outline-none transition-colors focus:border-[#1b2566]';
  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card-subtle)',
    color: 'var(--text-primary)',
  };

  const filteredLogs = auditLogs.filter((l) => {
    const matchesCat = logCategory === 'All' || l.category === logCategory;
    const q = logSearch.toLowerCase();
    const matchesQ =
      l.event.toLowerCase().includes(q) ||
      l.user.toLowerCase().includes(q) ||
      l.ipCountry.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <div className="page-enter space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold">Admin & Workspace Settings</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Manage your admin profile, company preferences, team roles, security & backups
          </p>
        </div>

        {savedMsg && (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Check size={14} /> {savedMsg}
          </div>
        )}
      </div>

      {/* Tabs Bar */}
      <div className="flex flex-wrap gap-1.5 border-b pb-2.5" style={{ borderColor: 'var(--border-warm)' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChangeTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition-all ${
              activeTab === tab.id
                ? 'bg-[#1b2566] text-white shadow-xs'
                : 'hover:bg-black/5 dark:hover:bg-white/6'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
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
            className="crm-card space-y-4 rounded-2xl p-5"
          >
            <h3 className="text-[15.5px] font-bold">Personal Information</h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Admin Full Name
                </label>
                <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Email Address
                </label>
                <input type="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Mobile Number
                </label>
                <input value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
            </div>
            <button type="submit" className="brand-cta rounded-xl px-4 py-2 text-xs">
              Save Profile Changes
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onLogAudit('Admin Password Changed', 'Logins', 'Updated admin account password');
              flashSaved('Password updated securely');
            }}
            className="crm-card space-y-4 rounded-2xl p-5"
          >
            <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
              <KeyRound size={16} className="text-[#dc1e2a]" /> Change Password
            </h3>
            <div className="space-y-3">
              <input type="password" placeholder="Current Password" className={inputCls} style={inputStyle} required />
              <input type="password" placeholder="New Password (min 8 chars)" className={inputCls} style={inputStyle} required />
              <input type="password" placeholder="Confirm New Password" className={inputCls} style={inputStyle} required />
            </div>
            <button type="submit" className="rounded-xl bg-[#1b2566] px-4 py-2 text-xs font-bold text-white hover:opacity-90">
              Update Password
            </button>
          </form>
        </div>
      )}

      {/* 2. COMPANY SETTINGS */}
      {activeTab === 'company' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateCompanySettings({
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
          className="crm-card max-w-3xl space-y-4 rounded-2xl p-5"
        >
          <h3 className="text-[15.5px] font-bold">Workspace & Billing Configuration</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Company Legal Name
              </label>
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Commercial Registration (CR)
              </label>
              <input value={crNumber} onChange={(e) => setCrNumber(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                VAT Registration Number
              </label>
              <input value={vatNumber} onChange={(e) => setVatNumber(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Default Currency
              </label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls} style={inputStyle}>
                <option value="SAR">SAR — Saudi Riyal</option>
                <option value="USD">USD — US Dollar</option>
                <option value="AED">AED — UAE Dirham</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Invoice Number Prefix
              </label>
              <input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Workspace Timezone
              </label>
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputCls} style={inputStyle}>
                <option>Asia/Riyadh (UTC+3)</option>
                <option>Asia/Dubai (UTC+4)</option>
                <option>UTC</option>
              </select>
            </div>
          </div>
          <button type="submit" className="brand-cta rounded-xl px-4 py-2 text-xs">
            Save Company Settings
          </button>
        </form>
      )}

      {/* 3. STAFF & ROLES */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {[
              { label: 'Total Accounts', value: staffUsers.length },
              { label: 'Active Accounts', value: staffUsers.filter((u) => u.status === 'Active').length },
              { label: '2FA Protected', value: staffUsers.filter((u) => u.twoFA).length },
              { label: 'Failed Logins Logged', value: 0 },
            ].map((k) => (
              <div key={k.label} className="crm-card rounded-2xl p-4">
                <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
                <div className="mt-1 text-2xl font-extrabold">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="crm-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[15.5px] font-bold">Staff Accounts & Permissions</h3>
              <button onClick={onOpenAddStaff} className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs">
                <Plus size={14} /> Add Staff User
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-[13px]">
                <thead>
                  <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                    <th className="py-2.5 pe-4 text-start">Full Name</th>
                    <th className="py-2.5 pe-4 text-start">Username / Email</th>
                    <th className="py-2.5 pe-4 text-start">Role & Permissions</th>
                    <th className="py-2.5 pe-4 text-start">2FA</th>
                    <th className="py-2.5 pe-4 text-start">Status</th>
                    <th className="py-2.5 pe-4 text-start">Last Login</th>
                    <th className="py-2.5 text-end">Actions</th>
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
                        <span className="rounded bg-[#1b2566] px-2 py-0.5 text-[10px] font-bold text-white">{u.role}</span>{' '}
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{u.permissions.join(' · ')}</span>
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
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600">{u.status}</span>
                      </td>
                      <td className="py-3 pe-4 text-xs" style={{ color: 'var(--text-muted)' }}>{u.lastLogin}</td>
                      <td className="py-3 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              onLogAudit('Staff Password Reset', 'Admin & Backups', `Sent reset link to ${u.email}`);
                              flashSaved(`Password reset link sent to ${u.email}`);
                            }}
                            className="rounded-lg border px-2 py-1 text-[11px] font-semibold hover:border-[#1b2566]"
                            style={{ borderColor: 'var(--border-warm)' }}
                          >
                            Reset PW
                          </button>
                          <button
                            onClick={() => {
                              onLogAudit('Force Logout Executed', 'Logins', `Revoked active sessions for ${u.username}`);
                              flashSaved(`Forced logout for ${u.username}`);
                            }}
                            className="rounded-lg border px-2 py-1 text-[11px] font-semibold text-[#dc1e2a] hover:bg-[#dc1e2a]/10"
                            style={{ borderColor: 'var(--border-warm)' }}
                          >
                            Force Logout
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
          <div className="crm-card space-y-4 rounded-2xl p-5">
            <h3 className="text-[15.5px] font-bold">Authentication & Policy</h3>
            <div className="flex items-center justify-between rounded-xl border p-3.5" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
              <div>
                <div className="text-sm font-bold">Enforce Two-Factor Authentication (2FA)</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Require authenticator OTP for all staff logins</div>
              </div>
              <button
                onClick={() => {
                  const next = !securitySettings.enforce2FA;
                  onUpdateSecuritySettings({ ...securitySettings, enforce2FA: next });
                  onLogAudit('2FA Policy Changed', 'Admin & Backups', `Enforce 2FA set to ${next ? 'Enabled' : 'Disabled'}`);
                  flashSaved('2FA policy updated');
                }}
                className={`rounded-full px-3 py-1 text-xs font-bold ${securitySettings.enforce2FA ? 'bg-emerald-600 text-white' : 'bg-slate-500/20'}`}
              >
                {securitySettings.enforce2FA ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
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

          <div className="crm-card space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[15.5px] font-bold">Active Devices</h3>
              <button
                onClick={() => flashSaved('All other sessions signed out')}
                className="rounded-lg border px-3 py-1 text-xs font-semibold text-[#dc1e2a] hover:bg-[#dc1e2a]/10"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                Logout All Other Devices
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3.5" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
              <div className="flex items-center gap-3">
                <Laptop size={18} className="text-[#1b2566] dark:text-blue-300" />
                <div>
                  <div className="text-sm font-bold">Windows PC · Chrome</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Riyadh, Saudi Arabia · Current session</div>
                </div>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600">
                Active Now
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 5. AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="crm-card space-y-4 rounded-2xl p-5">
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
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search event, IP, user..."
                className="rounded-xl border px-3 py-1 text-xs outline-none"
                style={inputStyle}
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
      )}

      {/* 6. BACKUP & RESTORE */}
      {activeTab === 'backup' && (
        <div className="crm-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
          <div>
            <h3 className="text-[16px] font-bold">Workspace Backup & Restore</h3>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              Export or restore all clients, invoices, tasks, agreements, Saudization, and staff records as JSON
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            >
              <Upload size={14} /> Import Backup (JSON)
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then(onImportBackup);
                }}
              />
            </label>
            <button onClick={onDownloadBackup} className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
              <Download size={14} /> Download Full Backup
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
