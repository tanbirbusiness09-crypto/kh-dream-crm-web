import React, { useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Globe,
  Link2,
  Mail,
  Plus,
  Receipt,
  Save,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  Client,
  ClientActivity,
  ClientActivityType,
  ClientDocument,
  ClientFile,
  ClientMember,
  ClientPortalCred,
  ClientTask,
  CompanySettings,
  Invoice,
  SaudiEmployee,
} from '../types/crm';
import { daysUntil, formatDisplayDate } from '../utils/crmHelpers';
import { printClientStatement, shareClientStatement } from '../lib/clientStatement';
import {
  deleteClientFileObject,
  isStorageReady,
  openClientFile,
  uploadClientFile,
} from '../lib/fileStorage';
import { deletePortalSecret, getPortalSecret, setPortalSecret } from '../lib/portalSecrets';
import { ClientAvatar } from './ClientAvatar';

interface ClientDossierViewProps {
  clients: Client[];
  selectedClientId: string;
  onSelectClient: (id: string) => void;
  invoices: Invoice[];
  tasks: ClientTask[];
  saudiEmployees: SaudiEmployee[];
  companySettings: CompanySettings;
  onUpdateClient: (client: Client) => void;
  onEditClient?: (client: Client) => void;
  onAudit?: (event: string, details: string) => void;
}

type DossierTab =
  | 'profile'
  | 'files'
  | 'portals'
  | 'invoices'
  | 'tasks'
  | 'saudization'
  | 'documents'
  | 'members'
  | 'activity';

export const ClientDossierView: React.FC<ClientDossierViewProps> = ({
  clients,
  selectedClientId,
  onSelectClient,
  invoices,
  tasks,
  saudiEmployees,
  companySettings,
  onUpdateClient,
  onEditClient,
  onAudit,
}) => {
  const [activeTab, setActiveTab] = useState<DossierTab>('profile');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Edit profile state
  const [editingContact, setEditingContact] = useState(false);
  const [editingCompany, setEditingCompany] = useState(false);

  // Portals state
  const [newPlatform, setNewPlatform] = useState<ClientPortalCred['platform']>('Absher');
  const [newPortalUser, setNewPortalUser] = useState('');
  const [newPortalPass, setNewPortalPass] = useState('');
  const [newPortalExp, setNewPortalExp] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, string>>({});
  const [portalError, setPortalError] = useState<string | null>(null);
  const [statementMsg, setStatementMsg] = useState<string | null>(null);

  // Document & Expiry state
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('CR Certificate');
  const [docExpiry, setDocExpiry] = useState('2027-01-15');

  // File upload state
  const [fileCategory, setFileCategory] = useState('Commercial');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  // Member state
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('Partner');
  const [memberId, setMemberId] = useState('');
  const [memberShare, setMemberShare] = useState('50');

  // Activity state
  const [activityType, setActivityType] = useState<ClientActivityType>('Note');
  const [activityText, setActivityText] = useState('');

  const client = clients.find((c) => c.id === selectedClientId) ?? clients[0];

  if (!client) {
    return (
      <div className="crm-card rounded-2xl p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        No clients available. Add a client first.
      </div>
    );
  }

  const clientInvoices = invoices.filter((i) => i.clientId === client.id || i.clientName === client.companyName);
  const clientTasks = tasks.filter((t) => t.clientId === client.id || t.clientName === client.companyName);
  const clientSaudi = saudiEmployees.filter((s) => s.clientName === client.companyName);
  const dueBalance = clientInvoices.reduce((sum, i) => sum + Math.max(0, i.total - i.paid), 0);
  const clientFiles = client.files ?? [];
  const expiredDocs = client.documents.filter((d) => d.daysLeft < 0);
  const expiringDocs = client.documents.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 30);
  const expiringPortals = client.portals.filter((p) => p.expiry && daysUntil(p.expiry) <= 30);
  const clientActivities = [...(client.activities ?? [])].sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
  );

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const patchClient = (patch: Partial<Client>) => {
    onUpdateClient({ ...client, ...patch });
  };

  const makeActivity = (
    type: ClientActivityType,
    title: string,
    detail?: string
  ): ClientActivity => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    title,
    detail,
    at: new Date().toISOString(),
  });

  const resolvePortalPassword = async (p: ClientPortalCred): Promise<string | null> => {
    if (revealedSecrets[p.id] !== undefined) return revealedSecrets[p.id];
    if (p.hasSecret) {
      const res = await getPortalSecret(client.clientCode, p.id);
      if (!res.ok || !res.password) {
        setPortalError(res.error ?? 'Password not found in vault.');
        return null;
      }
      setRevealedSecrets((prev) => ({ ...prev, [p.id]: res.password as string }));
      return res.password;
    }
    return p.password ?? '';
  };

  const revealPortalPassword = async (p: ClientPortalCred) => {
    const next = !visiblePasswords[p.id];
    setVisiblePasswords((prev) => ({ ...prev, [p.id]: next }));
    if (!next) return;
    const password = await resolvePortalPassword(p);
    if (password === null) {
      setVisiblePasswords((prev) => ({ ...prev, [p.id]: false }));
      return;
    }
    onAudit?.('Portal Password Revealed', `${p.platform} · ${client.companyName}`);
  };

  const copyPortalPassword = async (p: ClientPortalCred) => {
    const password = await resolvePortalPassword(p);
    if (password === null) return;
    copyText(`pw-${p.id}`, password);
    onAudit?.('Portal Password Copied', `${p.platform} · ${client.companyName}`);
  };

  const handleAddPortal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPortalUser.trim()) return;
    const id = `p-${Date.now()}`;
    const rawPassword = newPortalPass.trim();
    let hasSecret = false;
    if (rawPassword) {
      const saved = await setPortalSecret(client.clientCode, id, rawPassword);
      if (!saved.ok) {
        setPortalError(saved.error ?? 'Could not store the portal password securely.');
        return;
      }
      hasSecret = true;
    }
    const item: ClientPortalCred = {
      id,
      platform: newPlatform,
      username: newPortalUser.trim(),
      password: '',
      hasSecret,
      expiry: newPortalExp || undefined,
    };
    setPortalError(null);
    patchClient({
      portals: [...client.portals, item],
      activities: [
        makeActivity('Portal', 'Portal credentials added', `${item.platform} · ${item.username}`),
        ...(client.activities ?? []),
      ],
    });
    setNewPortalUser('');
    setNewPortalPass('');
    setNewPortalExp('');
  };

  const handleDeletePortal = async (p: ClientPortalCred) => {
    patchClient({ portals: client.portals.filter((x) => x.id !== p.id) });
    if (p.hasSecret) await deletePortalSecret(client.clientCode, p.id);
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    const daysLeft = daysUntil(docExpiry);
    const status: ClientDocument['status'] =
      daysLeft < 0 ? 'Expired' : daysLeft <= 60 ? 'Expiring Soon' : 'Valid';
    const doc: ClientDocument = {
      id: `doc-${Date.now()}`,
      title: docTitle.trim(),
      category: docCategory,
      expiryDate: docExpiry,
      daysLeft,
      status,
    };
    patchClient({
      documents: [doc, ...client.documents],
      activities: [
        makeActivity('Document', 'Expiry document added', `${doc.title} · expires ${doc.expiryDate}`),
        ...(client.activities ?? []),
      ],
    });
    setDocTitle('');
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!isStorageReady()) {
      setFileError('File storage is not configured.');
      return;
    }
    setUploadingFile(true);
    setFileError(null);
    const result = await uploadClientFile({
      file: f,
      category: fileCategory,
      clientId: client.id,
    });
    setUploadingFile(false);
    if (!result.file) {
      setFileError(result.error ?? 'Upload failed. Please try again.');
      return;
    }
    const uploaded = result.file;
    patchClient({
      files: [uploaded, ...clientFiles],
      activities: [
        makeActivity('File', 'File uploaded', `${uploaded.name} · ${uploaded.category}`),
        ...(client.activities ?? []),
      ],
    });
  };

  const handleRemoveFile = async (f: ClientFile) => {
    patchClient({ files: clientFiles.filter((x) => x.id !== f.id) });
    await deleteClientFileObject(f);
  };

  const handleOpenFile = async (f: ClientFile) => {
    const ok = await openClientFile(f);
    if (!ok) setFileError('Could not open this file. It may have been removed.');
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const usedShare = client.members.reduce((sum, x) => sum + x.sharePercent, 0);
    const remainingShare = Math.max(0, 100 - usedShare);
    const clampedShare = Math.min(remainingShare, Math.max(0, Number(memberShare) || 0));
    const m: ClientMember = {
      id: `m-${Date.now()}`,
      name: memberName.trim(),
      role: memberRole.trim() || 'Partner',
      idNumber: memberId.trim() || '1090000000',
      sharePercent: clampedShare,
    };
    patchClient({ members: [...client.members, m] });
    setMemberName('');
    setMemberId('');
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityText.trim()) return;
    const entry = makeActivity(activityType, activityText.trim());
    patchClient({ activities: [entry, ...(client.activities ?? [])] });
    setActivityText('');
  };

  const tabs: { id: DossierTab; label: string; count?: number }[] = [
    { id: 'profile', label: 'Company Profile' },
    { id: 'files', label: 'Company Files', count: clientFiles.length },
    { id: 'portals', label: 'Government Portals', count: client.portals.length },
    { id: 'invoices', label: 'Invoices', count: clientInvoices.length },
    { id: 'tasks', label: 'Tasks', count: clientTasks.length },
    { id: 'saudization', label: 'Saudization', count: clientSaudi.length },
    { id: 'documents', label: 'Documents & Expiry', count: client.documents.length },
    { id: 'members', label: 'Members', count: client.members.length },
    { id: 'activity', label: 'Activity', count: clientActivities.length },
  ];

  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-5">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold">Client Dossier</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Unified corporate profile, government portal vault, billing & compliance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={client.id}
            onChange={(e) => {
              onSelectClient(e.target.value);
              setEditingContact(false);
              setEditingCompany(false);
            }}
            className="rounded-xl border px-3.5 py-2 text-[13px] font-semibold outline-none"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.clientCode} · {c.companyName}
              </option>
            ))}
          </select>

          <button
            onClick={() => copyText('portal-link', `${window.location.origin}/portal/${client.clientCode}`)}
            className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition-colors hover:border-[#1b2566]"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
          >
            {copiedKey === 'portal-link' ? <Check size={15} className="text-emerald-500" /> : <Link2 size={15} className="text-[#dc1e2a]" />}
            <span>{copiedKey === 'portal-link' ? 'Portal Link Copied' : 'Client Portal Link'}</span>
          </button>

          {onEditClient && (
            <button
              onClick={() => onEditClient(client)}
              className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px]"
            >
              <Edit3 size={14} /> Edit All Information
            </button>
          )}
        </div>
      </div>

      {/* Client Summary Header */}
      <div className="hero-surface brand-pattern rounded-[18px] p-6 text-white">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <ClientAvatar client={client} size="xl" />
            <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-white/15 px-2.5 py-0.5 font-mono text-xs font-bold">
                {client.clientCode}
              </span>
              <span className="rounded-full bg-[#dc1e2a] px-2.5 py-0.5 text-xs font-bold">
                {client.clientType}
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                {client.status}
              </span>
              <span className="rounded-full bg-blue-500/25 px-2.5 py-0.5 text-xs font-bold text-blue-100">
                AM: {client.accountManagerName || client.accountManager || 'Unassigned'}
              </span>
            </div>
            <h2 className="mt-2 text-[22px] font-extrabold">
              {client.companyName}{' '}
              <span className="text-base font-normal text-slate-300">· {client.arabicName}</span>
            </h2>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-200">
              <span>CONTACT: <strong>{client.name}</strong></span>
              <span>MOBILE: <strong>{client.phone}</strong></span>
              <span>CR: <strong>{client.crNumber}</strong></span>
              <span>MISA: <strong>{client.misaNumber}</strong></span>
            </div>
          </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Due Balance', value: `${dueBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR` },
              { label: 'Active Tasks', value: clientTasks.length },
              { label: 'Saudi Staff', value: clientSaudi.length },
              { label: 'Documents', value: client.documents.length },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5">
                <div className="text-xs font-semibold text-slate-200">{stat.label}</div>
                <div className="mt-0.5 text-base font-extrabold">{stat.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 8-Tab Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b pb-2.5" style={{ borderColor: 'var(--border-warm)' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-[#1b2566] text-white shadow-xs'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-[#dc1e2a]/12 text-[#dc1e2a]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: COMPANY PROFILE (Editable) */}
      {activeTab === 'profile' && (
        <div className="space-y-4">
          {(expiredDocs.length > 0 || expiringDocs.length > 0 || expiringPortals.length > 0) && (
            <div className="crm-card rounded-2xl border p-4" style={{ borderColor: 'rgba(220,30,42,0.35)' }}>
              <div className="text-sm font-extrabold text-[#dc1e2a]">Attention needed</div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                {expiredDocs.map((d) => (
                  <span key={d.id} className="rounded-full bg-red-500/15 px-2.5 py-1 text-[#dc1e2a]">
                    {d.title} expired {Math.abs(d.daysLeft)}d ago
                  </span>
                ))}
                {expiringDocs.map((d) => (
                  <span key={d.id} className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-600">
                    {d.title} expires in {d.daysLeft}d
                  </span>
                ))}
                {expiringPortals.map((p) => (
                  <span key={p.id} className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-600">
                    {p.platform} password expires {p.expiry}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Contact Person Card */}
          <div className="crm-card rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
                <Users size={17} className="text-[#dc1e2a]" /> Contact Person
              </h3>
              <button
                onClick={() => setEditingContact((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-[#1b2566]"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                {editingContact ? <><Save size={13} className="text-emerald-500" /> Done</> : <><Edit3 size={13} /> Edit</>}
              </button>
            </div>
            <div className="space-y-2.5 text-[13px]">
              {([
                { key: 'name', label: 'Full Name' },
                { key: 'email', label: 'Email' },
                { key: 'phone', label: 'Mobile' },
                { key: 'idIqama', label: 'ID / Iqama' },
                { key: 'dob', label: 'Date of Birth' },
                { key: 'nationality', label: 'Nationality' },
                { key: 'address', label: 'Address' },
              ] as const).map((row) => (
                <div
                  key={row.key}
                  className="hover-row flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                      {row.label}
                    </div>
                    {editingContact ? (
                      <input
                        value={client[row.key]}
                        onChange={(e) => patchClient({ [row.key]: e.target.value })}
                        className="mt-1 w-full rounded-lg border px-2 py-1 text-xs outline-none"
                        style={inputStyle}
                      />
                    ) : (
                      <div className="truncate font-semibold">{client[row.key]}</div>
                    )}
                  </div>
                  {!editingContact && (
                    <button onClick={() => copyText(row.key, client[row.key])} className="rounded-lg p-1.5 hover:bg-black/5" title="Copy">
                      {copiedKey === row.key ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Company Details Card */}
          <div className="crm-card rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
                <Building2 size={17} className="text-[#1b2566] dark:text-blue-300" /> Company Details
              </h3>
              <button
                onClick={() => setEditingCompany((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-[#1b2566]"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                {editingCompany ? <><Save size={13} className="text-emerald-500" /> Done</> : <><Edit3 size={13} /> Edit</>}
              </button>
            </div>
            <div className="space-y-2.5 text-[13px]">
              {([
                { key: 'companyName', label: 'English Name' },
                { key: 'arabicName', label: 'Arabic Name' },
                { key: 'clientCode', label: 'Client ID' },
                { key: 'crNumber', label: 'CR Number' },
                { key: 'misaNumber', label: 'MISA Licence Number' },
                { key: 'licenceType', label: 'Licence Type' },
                { key: 'commercialActivity', label: 'Main Activity' },
                { key: 'shortAddress', label: 'Short Address' },
              ] as const).map((row) => (
                <div
                  key={row.key}
                  className="hover-row flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                      {row.label}
                    </div>
                    {editingCompany ? (
                      <input
                        value={client[row.key]}
                        onChange={(e) => patchClient({ [row.key]: e.target.value })}
                        className="mt-1 w-full rounded-lg border px-2 py-1 text-xs outline-none"
                        style={inputStyle}
                      />
                    ) : (
                      <div className="truncate font-semibold">{client[row.key]}</div>
                    )}
                  </div>
                  {!editingCompany && (
                    <button onClick={() => copyText(`comp-${row.key}`, client[row.key])} className="rounded-lg p-1.5 hover:bg-black/5" title="Copy">
                      {copiedKey === `comp-${row.key}` ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* TAB 2: COMPANY FILES */}
      {activeTab === 'files' && (
        <div className="crm-card space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
              <FolderOpen size={17} className="text-[#1b2566] dark:text-blue-300" /> Company Files Vault
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={fileCategory}
                onChange={(e) => setFileCategory(e.target.value)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                style={inputStyle}
              >
                <option>Commercial</option>
                <option>MISA / Legal</option>
                <option>Tax / ZATCA</option>
                <option>Contracts</option>
              </select>
              <label className={`brand-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs ${uploadingFile ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}>
                <Upload size={14} /> {uploadingFile ? 'Uploading…' : 'Upload File'}
                <input type="file" className="hidden" onChange={handleUploadFile} disabled={uploadingFile} />
              </label>
            </div>
          </div>

          {fileError && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
              {fileError}
            </div>
          )}

          {clientFiles.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No files uploaded yet for {client.companyName}.
            </div>
          ) : (
            <div className="space-y-2">
              {clientFiles.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="font-bold">{f.name}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {f.category} · {f.size} · Uploaded {formatDisplayDate(f.uploadedAt)}
                      {f.uploadedBy ? ` · ${f.uploadedBy}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(f.storagePath || f.fileDataUrl) && (
                      <button
                        onClick={() => handleOpenFile(f)}
                        className="rounded-lg border p-1.5 text-[#1b2566] hover:bg-black/5 dark:text-blue-300"
                        style={{ borderColor: 'var(--border-warm)' }}
                        title="Open / download"
                      >
                        <Download size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => handleRemoveFile(f)}
                      className="rounded-lg border p-1.5 text-red-500 hover:bg-red-500/10"
                      style={{ borderColor: 'var(--border-warm)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GOVERNMENT PORTALS */}
      {activeTab === 'portals' && (
        <div className="crm-card space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
              <Globe size={17} className="text-[#dc1e2a]" /> Government Portals Vault
            </h3>
            <form onSubmit={handleAddPortal} className="flex flex-wrap items-center gap-2">
              <select
                value={newPlatform}
                onChange={(e) => setNewPlatform(e.target.value as ClientPortalCred['platform'])}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                style={inputStyle}
              >
                {(['MISA', 'Qiwa', 'Muqeem', 'Mudad', 'ZATCA', 'Chamber', 'CR', 'Absher'] as const).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                required
                value={newPortalUser}
                onChange={(e) => setNewPortalUser(e.target.value)}
                placeholder="Username / ID"
                className="rounded-xl border px-3 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <input
                type="password"
                autoComplete="new-password"
                value={newPortalPass}
                onChange={(e) => setNewPortalPass(e.target.value)}
                placeholder="Password"
                className="rounded-xl border px-3 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <input
                type="date"
                value={newPortalExp}
                onChange={(e) => setNewPortalExp(e.target.value)}
                className="rounded-xl border px-2.5 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <button type="submit" className="brand-cta inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs">
                <Plus size={14} /> Add
              </button>
            </form>
          </div>

          {portalError && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
              {portalError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {client.portals.map((p) => {
              const showPw = !!visiblePasswords[p.id];
              const passwordText = showPw
                ? revealedSecrets[p.id] ?? (p.hasSecret ? '…' : p.password || '—')
                : '••••••••••';
              return (
                <div
                  key={p.id}
                  className="rounded-xl border p-4"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-[#1b2566] px-2 py-0.5 text-xs font-bold text-white">
                        {p.platform}
                      </span>
                      {p.hasSecret && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                          Encrypted
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {p.expiry && (
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                          Exp: {p.expiry}
                        </span>
                      )}
                      <button
                        onClick={() => handleDeletePortal(p)}
                        className="rounded p-1 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Username</div>
                  <div className="flex items-center justify-between font-mono text-xs font-bold">
                    <span>{p.username}</span>
                    <button onClick={() => copyText(p.id, p.username)} className="p-1 hover:opacity-75">
                      {copiedKey === p.id ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    </button>
                  </div>
                  <div className="mt-2 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Password</div>
                  <div className="flex items-center justify-between font-mono text-xs font-bold">
                    <span>{passwordText}</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => revealPortalPassword(p)}
                        className="p-1 hover:opacity-75"
                        title={showPw ? 'Hide password' : 'Reveal password'}
                      >
                        {showPw ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                      <button
                        onClick={() => copyPortalPassword(p)}
                        className="p-1 hover:opacity-75"
                        title="Copy password"
                      >
                        {copiedKey === `pw-${p.id}` ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: INVOICES */}
      {activeTab === 'invoices' && (
        <div className="crm-card rounded-2xl p-5">
          <h3 className="mb-3 flex items-center gap-2 text-[15.5px] font-bold">
            <Receipt size={17} className="text-[#dc1e2a]" /> Client Invoices
            <div className="ms-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const ok = shareClientStatement(client, clientInvoices, companySettings, 'whatsapp');
                  if (!ok) {
                    setStatementMsg('No mobile number on this client — add one in Contacts first.');
                    return;
                  }
                  setStatementMsg(null);
                  onAudit?.('Client Statement Shared', `${client.companyName} · WhatsApp`);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold hover:border-emerald-600"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                <Share2 size={13} /> WhatsApp
              </button>
              {client.email && (
                <button
                  type="button"
                  onClick={() => {
                    shareClientStatement(client, clientInvoices, companySettings, 'email');
                    onAudit?.('Client Statement Shared', `${client.companyName} · Email`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold hover:border-[#1b2566]"
                  style={{ borderColor: 'var(--border-warm)' }}
                >
                  <Mail size={13} /> Email
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  printClientStatement(client, clientInvoices, companySettings);
                  onAudit?.('Client Statement Printed', `${client.companyName} · ${client.clientCode}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold hover:border-[#1b2566]"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                <Download size={13} /> Statement / PDF
              </button>
            </div>
          </h3>

          {statementMsg && (
            <div className="mb-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {statementMsg}
            </div>
          )}
          {clientInvoices.length === 0 ? (
            <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No invoices for this client.</p>
          ) : (
            <div className="space-y-2.5">
              {clientInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="font-bold">{inv.invoiceNo}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Due {inv.dueDate}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#dc1e2a]">{inv.total.toLocaleString()} SAR</span>
                    <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-bold text-red-600">{inv.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: TASKS */}
      {activeTab === 'tasks' && (
        <div className="crm-card rounded-2xl p-5">
          <h3 className="mb-3 text-[15.5px] font-bold">Client Tasks</h3>
          {clientTasks.length === 0 ? (
            <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No tasks assigned to {client.companyName} yet.</p>
          ) : (
            <div className="space-y-2">
              {clientTasks.map((tk) => (
                <div
                  key={tk.id}
                  className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="font-bold">{tk.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{tk.platform} · Due {tk.dueDate}</div>
                  </div>
                  <span className="rounded-full bg-[#1b2566]/10 px-2.5 py-0.5 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                    {tk.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SAUDIZATION */}
      {activeTab === 'saudization' && (
        <div className="crm-card rounded-2xl p-5">
          <h3 className="mb-3 text-[15.5px] font-bold">Saudi Staff Placed</h3>
          {clientSaudi.length === 0 ? (
            <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>No Saudi employees linked to {client.companyName}.</p>
          ) : (
            <div className="space-y-2">
              {clientSaudi.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="font-bold">{s.name} · ID {s.nationalId}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Renewal: {s.renewalDate}</div>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: DOCUMENTS & EXPIRY */}
      {activeTab === 'documents' && (
        <div className="crm-card space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
              <FileText size={17} className="text-[#dc1e2a]" /> Documents & Expiry Tracker
            </h3>
            <form onSubmit={handleAddDocument} className="flex flex-wrap items-center gap-2">
              <input
                required
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document title (e.g., Balady License)"
                className="rounded-xl border px-3 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <select
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                style={inputStyle}
              >
                <option>CR Certificate</option>
                <option>MISA License</option>
                <option>Balady License</option>
                <option>Chamber of Commerce</option>
                <option>GOSI / ZATCA</option>
                <option>Iqama</option>
              </select>
              <input
                type="date"
                value={docExpiry}
                onChange={(e) => setDocExpiry(e.target.value)}
                className="rounded-xl border px-2.5 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <button type="submit" className="brand-cta inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs">
                <Plus size={14} /> Add Expiry
              </button>
            </form>
          </div>

          {client.documents.length === 0 ? (
            <div className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No expiry documents added yet. Added documents automatically appear on the Dashboard Expiry Overview.
            </div>
          ) : (
            <div className="space-y-2">
              {client.documents.map((d) => {
                const liveDaysLeft = daysUntil(d.expiryDate);
                const liveStatus: ClientDocument['status'] =
                  liveDaysLeft < 0 ? 'Expired' : liveDaysLeft <= 60 ? 'Expiring Soon' : 'Valid';
                return (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="font-bold">{d.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {d.category} · Expires {d.expiryDate} ({liveDaysLeft < 0 ? `${Math.abs(liveDaysLeft)}d overdue` : `${liveDaysLeft}d left`})
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        liveStatus === 'Expired'
                          ? 'bg-red-500/15 text-[#dc1e2a]'
                          : liveStatus === 'Expiring Soon'
                          ? 'bg-amber-500/15 text-amber-600'
                          : 'bg-emerald-500/15 text-emerald-600'
                      }`}
                    >
                      {liveStatus}
                    </span>
                    <button
                      onClick={() => patchClient({ documents: client.documents.filter((x) => x.id !== d.id) })}
                      className="rounded-lg border p-1 text-red-500 hover:bg-red-500/10"
                      style={{ borderColor: 'var(--border-warm)' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 8: MEMBERS */}
      {activeTab === 'members' && (
        <div className="crm-card space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
              <ShieldCheck size={17} className="text-[#1b2566] dark:text-blue-300" /> Partners & Authorized Signatories
            </h3>
            <form onSubmit={handleAddMember} className="flex flex-wrap items-center gap-2">
              <input
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Member Name"
                className="rounded-xl border px-3 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <input
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                placeholder="Role"
                className="w-28 rounded-xl border px-3 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <input
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                placeholder="ID / Iqama"
                className="w-32 rounded-xl border px-3 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <input
                type="number"
                value={memberShare}
                onChange={(e) => setMemberShare(e.target.value)}
                placeholder="Share %"
                className="w-20 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
                style={inputStyle}
              />
              <button type="submit" className="brand-cta inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs">
                <Plus size={14} /> Add
              </button>
            </form>
          </div>

          {(client.contacts ?? []).length > 0 && (
            <div className="space-y-2 rounded-xl border p-4" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
              <div className="text-sm font-extrabold">Additional Contacts</div>
              {(client.contacts ?? []).map((ct) => (
                <div key={ct.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}>
                  <div>
                    <div className="font-bold">{ct.name} · {ct.role}</div>
                    <div style={{ color: 'var(--text-muted)' }}>
                      {ct.phone}{ct.phone && ct.email ? ' · ' : ''}{ct.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {ct.phone && (
                      <a href={`tel:${ct.phone}`} className="rounded-lg border px-2 py-1 hover:border-[#1b2566]" style={{ borderColor: 'var(--border-warm)' }}>
                        Call
                      </a>
                    )}
                    {ct.email && (
                      <a href={`mailto:${ct.email}`} className="rounded-lg border px-2 py-1 hover:border-[#1b2566]" style={{ borderColor: 'var(--border-warm)' }}>
                        Email
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2.5">
            {client.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border px-4 py-3 text-[13.5px]"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <div>
                  <div className="font-bold">{m.name}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {m.role} · ID {m.idNumber}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#1b2566]/10 px-3 py-1 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                    {m.sharePercent}% Share
                  </span>
                  <button
                    onClick={() => patchClient({ members: client.members.filter((x) => x.id !== m.id) })}
                    className="rounded-lg border p-1.5 text-red-500 hover:bg-red-500/10"
                    style={{ borderColor: 'var(--border-warm)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* TAB: ACTIVITY TIMELINE */}
      {activeTab === 'activity' && (
        <div className="crm-card space-y-4 rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-[15.5px] font-bold">
            <FileText size={17} className="text-[#1b2566] dark:text-blue-300" /> Activity Timeline
          </h3>
          <form onSubmit={handleAddActivity} className="flex flex-wrap items-center gap-2">
            <select
              value={activityType}
              onChange={(e) => setActivityType(e.target.value as ClientActivityType)}
              className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
              style={inputStyle}
            >
              {(['Note', 'Call', 'Meeting'] as const).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              value={activityText}
              onChange={(e) => setActivityText(e.target.value)}
              placeholder="Log a call, meeting or note for this client..."
              className="min-w-[240px] flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none"
              style={inputStyle}
            />
            <button type="submit" className="brand-cta inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs">
              <Plus size={14} /> Add Activity
            </button>
          </form>

          {clientActivities.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No activity logged yet. Calls, notes and document uploads will appear here.
            </div>
          ) : (
            <div className="space-y-2">
              {clientActivities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start gap-3 rounded-xl border px-4 py-3"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <span className="mt-0.5 shrink-0 rounded-md bg-[#1b2566]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                    {a.type}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{a.title}</div>
                    {a.detail && (
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{a.detail}</div>
                    )}
                    <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {new Date(a.at).toLocaleString('en-GB')}
                      {a.by ? ` · ${a.by}` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      patchClient({ activities: (client.activities ?? []).filter((x) => x.id !== a.id) })
                    }
                    className="shrink-0 rounded p-1 text-red-500 hover:bg-red-500/10"
                    title="Delete entry"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
