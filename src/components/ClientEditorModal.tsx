import React, { useEffect, useState } from 'react';
import {
  Building2,
  Download,
  FileText,
  Globe,
  Plus,
  Save,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Client,
  ClientDocument,
  ClientFile,
  ClientMember,
  ClientPortalCred,
  StaffUser,
  TaskPlatform,
} from '../types/crm';
import {
  addDaysISO,
  compressImageToDataUrl,
  daysUntil,
  todayISO,
} from '../utils/crmHelpers';
import {
  deleteClientFileObject,
  isStorageReady,
  openClientFile,
  uploadClientFile,
} from '../lib/fileStorage';
import { ClientAvatar } from './ClientAvatar';

type EditorTab = 'company' | 'contact' | 'docs' | 'portals';

const PLATFORMS: TaskPlatform[] = [
  'MISA',
  'Qiwa',
  'Muqeem',
  'Mudad',
  'ZATCA',
  'Chamber',
  'CR',
  'Absher',
  'Gmail',
  'Other',
];

interface ClientEditorModalProps {
  open: boolean;
  client: Client | null; // null = Add New Client, non-null = Edit existing Client
  nextClientCode: string;
  staffUsers?: StaffUser[];
  currentUserEmail?: string;
  currentUserName?: string;
  onClose: () => void;
  onSave: (clientData: Omit<Client, 'id' | 'clientCode' | 'createdAt'>, existingId?: string) => boolean;
}

function makeBlankDraft(): Omit<Client, 'id' | 'clientCode' | 'createdAt'> {
  return {
    companyName: '',
    arabicName: '',
    name: '',
    clientType: 'Main',
    status: 'Active',
    crNumber: '',
    misaNumber: '',
    licenceType: '100% Foreign Investment (Service)',
    commercialActivity: 'General Trading & Contracting',
    shortAddress: 'RDRA4120',
    idIqama: '',
    dob: '',
    nationality: 'Saudi Arabia',
    email: '',
    phone: '+966 50 ',
    address: 'Al Olaya, Riyadh, Saudi Arabia',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    avatarUrl: undefined,
    portals: [],
    documents: [],
    files: [],
    members: [],
  };
}

export const ClientEditorModal: React.FC<ClientEditorModalProps> = ({
  open,
  client,
  nextClientCode,
  staffUsers = [],
  currentUserEmail,
  currentUserName,
  onClose,
  onSave,
}) => {
  const [tab, setTab] = useState<EditorTab>('company');
  const [draft, setDraft] = useState<Omit<Client, 'id' | 'clientCode' | 'createdAt'>>(makeBlankDraft);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [storageClientId, setStorageClientId] = useState('');
  const [uploading, setUploading] = useState(false);

  // Quick sub-item inputs
  const [fileCategory, setFileCategory] = useState('CR & License');
  const [docTitle, setDocTitle] = useState('');
  const [docCat, setDocCat] = useState('CR');
  const [docExpiry, setDocExpiry] = useState(() => addDaysISO(todayISO(), 90));
  const [portalPlatform, setPortalPlatform] = useState<TaskPlatform>('Qiwa');
  const [portalUser, setPortalUser] = useState('');
  const [portalPass, setPortalPass] = useState('');
  const [portalExp, setPortalExp] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('Partner');
  const [memberId, setMemberId] = useState('');
  const [memberShare, setMemberShare] = useState('25');

  useEffect(() => {
    if (!open) return;
    setTab('company');
    setErrorMsg(null);
    if (client) {
      const { id: _id, clientCode: _code, createdAt: _created, ...rest } = client;
      setDraft({ ...rest, files: rest.files ?? [] });
      setStorageClientId(client.id);
    } else {
      setDraft({
        ...makeBlankDraft(),
        accountManager: currentUserEmail ?? '',
        accountManagerName: currentUserName ?? '',
      });
      setStorageClientId(`draft-${Date.now().toString(36)}`);
    }
    setUploading(false);
  }, [open, client, currentUserEmail, currentUserName]);

  if (!open) return null;

  const inputCls =
    'w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none focus:border-[#1b2566] dark:focus:border-blue-400';
  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card-subtle)',
    color: 'var(--text-primary)',
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 256);
      setDraft((prev) => ({ ...prev, avatarUrl: dataUrl }));
      setErrorMsg(null);
    } catch {
      setErrorMsg('Could not process image. Please try another PNG, JPG, or WebP.');
    }
    e.target.value = '';
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isStorageReady()) {
      setErrorMsg('File storage is not configured. Please contact the administrator.');
      return;
    }
    setUploading(true);
    setErrorMsg(null);
    const result = await uploadClientFile({
      file,
      category: fileCategory,
      clientId: storageClientId || 'unassigned',
    });
    setUploading(false);
    if (!result.file) {
      setErrorMsg(result.error ?? 'Upload failed. Please try again.');
      return;
    }
    const uploaded = result.file;
    setDraft((prev) => ({ ...prev, files: [uploaded, ...(prev.files ?? [])] }));
  };

  const handleRemoveFile = async (f: ClientFile) => {
    setDraft((prev) => ({ ...prev, files: (prev.files ?? []).filter((x) => x.id !== f.id) }));
    await deleteClientFileObject(f);
  };

  const handleOpenFile = async (f: ClientFile) => {
    const ok = await openClientFile(f);
    if (!ok) setErrorMsg('Could not open this file. It may have been removed.');
  };

  const handleAddDoc = () => {
    if (!docTitle.trim()) return;
    const left = daysUntil(docExpiry);
    const status: ClientDocument['status'] =
      left < 0 ? 'Expired' : left <= 60 ? 'Expiring Soon' : 'Valid';
    const nextDoc: ClientDocument = {
      id: `doc-${Date.now()}`,
      title: docTitle.trim(),
      category: docCat,
      expiryDate: docExpiry,
      daysLeft: left,
      status,
    };
    setDraft((prev) => ({ ...prev, documents: [nextDoc, ...prev.documents] }));
    setDocTitle('');
  };

  const handleAddPortal = () => {
    if (!portalUser.trim()) return;
    const nextPortal: ClientPortalCred = {
      id: `p-${Date.now()}`,
      platform: portalPlatform,
      username: portalUser.trim(),
      password: portalPass.trim(),
      expiry: portalExp.trim() || undefined,
    };
    setDraft((prev) => ({ ...prev, portals: [...prev.portals, nextPortal] }));
    setPortalUser('');
    setPortalPass('');
    setPortalExp('');
  };

  const handleAddMember = () => {
    if (!memberName.trim()) return;
    const used = draft.members.reduce((sum, m) => sum + m.sharePercent, 0);
    const remaining = Math.max(0, 100 - used);
    const share = Math.min(remaining, Math.max(0, Number(memberShare) || 0));
    const nextMember: ClientMember = {
      id: `m-${Date.now()}`,
      name: memberName.trim(),
      role: memberRole.trim() || 'Partner',
      idNumber: memberId.trim() || '1090000000',
      sharePercent: share,
    };
    setDraft((prev) => ({ ...prev, members: [...prev.members, nextMember] }));
    setMemberName('');
    setMemberId('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.companyName.trim()) {
      setTab('company');
      setErrorMsg('Company Name is required.');
      return;
    }
    const ok = onSave(
      {
        ...draft,
        companyName: draft.companyName.trim(),
        arabicName: draft.arabicName.trim() || draft.companyName.trim(),
        name: draft.name.trim() || 'Authorized Representative',
        crNumber: draft.crNumber.trim() || '1010990011',
        misaNumber: draft.misaNumber.trim() || '10293847',
      },
      client?.id
    );
    if (ok) onClose();
    else setErrorMsg('Could not save client changes (storage limit reached).');
  };

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'company', label: '1. Photo & Company', icon: <Building2 size={14} /> },
    { id: 'contact', label: '2. Contact Person', icon: <Users size={14} /> },
    { id: 'docs', label: '3. Docs & Files', icon: <FileText size={14} /> },
    { id: 'portals', label: '4. Portals & Partners', icon: <Globe size={14} /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="crm-card flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b pb-3.5" style={{ borderColor: 'var(--border-warm)' }}>
          <div>
            <h2 className="text-lg font-extrabold sm:text-xl">
              {client ? `Edit Client — ${client.companyName}` : `Add New Client (${nextClientCode})`}
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              Upload profile photo, edit corporate &amp; contact details, and manage documents, files &amp; portals
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Step Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                tab === item.id ? 'bg-[#1b2566] text-white' : 'border'
              }`}
              style={tab !== item.id ? { borderColor: 'var(--border-warm)' } : undefined}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-[#dc1e2a]/35 bg-[#dc1e2a]/10 px-3 py-2 text-xs font-bold text-[#dc1e2a]">
            {errorMsg}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
          {tab === 'company' && (
            <>
              {/* Profile Picture Upload */}
              <div
                className="flex flex-wrap items-center gap-4 rounded-2xl border border-dashed p-4"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <ClientAvatar
                  client={{
                    companyName: draft.companyName || 'New Client',
                    name: draft.name,
                    avatarUrl: draft.avatarUrl,
                    status: draft.status,
                  }}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold">Client Profile Picture / Logo</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    PNG, JPG or WebP — automatically resized for fast CRM performance
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold hover:border-[#1b2566]" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}>
                    <Upload size={14} /> Upload Photo
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  {draft.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, avatarUrl: undefined }))}
                      className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-[#dc1e2a] hover:bg-red-500/10 dark:border-red-900"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Company Name *</label>
                  <input required value={draft.companyName} onChange={(e) => setDraft({ ...draft, companyName: e.target.value })} placeholder="e.g. Kh Dream Company" className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Arabic Name</label>
                  <input value={draft.arabicName} onChange={(e) => setDraft({ ...draft, arabicName: e.target.value })} placeholder="الاسم بالعربية" className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Client Type</label>
                  <select value={draft.clientType} onChange={(e) => setDraft({ ...draft, clientType: e.target.value as Client['clientType'] })} className={inputCls} style={inputStyle}>
                    <option value="Main">Main</option>
                    <option value="Khedma">Khedma</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Account Status</label>
                  <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Client['status'] })} className={inputCls} style={inputStyle}>
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Account Manager</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={draft.accountManager ?? ''}
                      onChange={(e) => {
                        const email = e.target.value;
                        const person = staffUsers.find((s) => s.email.toLowerCase() === email.toLowerCase());
                        setDraft((prev) => ({
                          ...prev,
                          accountManager: email,
                          accountManagerName: person?.fullName ?? (email === currentUserEmail ? currentUserName : ''),
                        }));
                      }}
                      className={inputCls}
                      style={inputStyle}
                    >
                      <option value="">Unassigned</option>
                      {staffUsers.filter((s) => s.status === 'Active').map((s) => (
                        <option key={s.id} value={s.email}>
                          {s.fullName} · {s.role}
                        </option>
                      ))}
                    </select>
                    {currentUserEmail && draft.accountManager !== currentUserEmail && (
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({
                          ...prev,
                          accountManager: currentUserEmail,
                          accountManagerName: currentUserName ?? '',
                        }))}
                        className="shrink-0 rounded-lg border px-2.5 py-2 text-[11px] font-bold hover:border-[#1b2566]"
                        style={{ borderColor: 'var(--border-warm)' }}
                      >
                        Assign to me
                      </button>
                    )}
                  </div>
                  <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Employee responsible for this client. Staff only see their own clients by default.
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>CR Number</label>
                  <input value={draft.crNumber} onChange={(e) => setDraft({ ...draft, crNumber: e.target.value })} placeholder="1010552211" className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>MISA Number</label>
                  <input value={draft.misaNumber} onChange={(e) => setDraft({ ...draft, misaNumber: e.target.value })} placeholder="10293847" className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Commercial Activity</label>
                  <input value={draft.commercialActivity} onChange={(e) => setDraft({ ...draft, commercialActivity: e.target.value })} className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Short Address</label>
                  <input value={draft.shortAddress} onChange={(e) => setDraft({ ...draft, shortAddress: e.target.value })} className={inputCls} style={inputStyle} />
                </div>
              </div>
            </>
          )}

          {tab === 'contact' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Contact Full Name</label>
                <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Khalid Al-Mansoor" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Mobile</label>
                <input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+966 50 000 0000" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Email</label>
                <input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="client@company.sa" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>ID / Iqama</label>
                <input value={draft.idIqama} onChange={(e) => setDraft({ ...draft, idIqama: e.target.value })} placeholder="1098765432" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Nationality</label>
                <input value={draft.nationality} onChange={(e) => setDraft({ ...draft, nationality: e.target.value })} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Date of Birth</label>
                <input type="date" value={draft.dob} onChange={(e) => setDraft({ ...draft, dob: e.target.value })} className={inputCls} style={inputStyle} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Address</label>
                <input value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} className={inputCls} style={inputStyle} />
              </div>
            </div>
          )}

          {tab === 'docs' && (
            <div className="space-y-4">
              {/* Company Files Upload */}
              <div className="rounded-xl border p-3.5 space-y-3" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-extrabold">Company Files ({(draft.files ?? []).length})</div>
                  <div className="flex items-center gap-2">
                    <select value={fileCategory} onChange={(e) => setFileCategory(e.target.value)} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none" style={inputStyle}>
                      <option>CR &amp; License</option>
                      <option>Contract / Agreement</option>
                      <option>ID / Passport</option>
                      <option>Tax / ZATCA</option>
                    </select>
                    <label className={`brand-cta inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${uploading ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}>
                      <Upload size={13} /> {uploading ? 'Uploading…' : 'Upload File'}
                      <input type="file" onChange={handleFileUpload} disabled={uploading} className="hidden" />
                    </label>
                  </div>
                </div>
                {errorMsg && (
                  <div className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
                    {errorMsg}
                  </div>
                )}
                {(draft.files ?? []).length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(draft.files ?? []).map((f) => (
                      <div key={f.id} className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}>
                        <div className="min-w-0">
                          <div className="truncate font-bold">{f.name}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{f.category} · {f.size}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenFile(f)}
                            className="rounded p-1 text-[#1b2566] hover:bg-black/5 dark:text-blue-300"
                            title="Open / download"
                          >
                            <Download size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(f)}
                            className="rounded p-1 text-[#dc1e2a] hover:bg-red-500/10"
                            title="Remove file"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Expiry Documents */}
              <div className="rounded-xl border p-3.5 space-y-3" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="text-sm font-extrabold">Expiry Documents ({draft.documents.length})</div>
                <div className="flex flex-wrap gap-2">
                  <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Document Title (e.g. MISA License)" className="min-w-[180px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <select value={docCat} onChange={(e) => setDocCat(e.target.value)} className="rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle}>
                    <option>CR</option><option>MISA License</option><option>Municipality</option><option>Chamber</option><option>ZATCA</option>
                  </select>
                  <input type="date" value={docExpiry} onChange={(e) => setDocExpiry(e.target.value)} className="rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <button type="button" onClick={handleAddDoc} className="inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-3 py-1.5 text-xs font-bold text-white">
                    <Plus size={13} /> Add
                  </button>
                </div>
                {draft.documents.length > 0 && (
                  <div className="space-y-1.5">
                    {draft.documents.map((d) => (
                      <div key={d.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}>
                        <span>{d.title} · {d.category} · Expires {d.expiryDate}</span>
                        <button type="button" onClick={() => setDraft((prev) => ({ ...prev, documents: prev.documents.filter((x) => x.id !== d.id) }))} className="text-[#dc1e2a] hover:opacity-75">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'portals' && (
            <div className="space-y-4">
              {/* Portals */}
              <div className="rounded-xl border p-3.5 space-y-3" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="text-sm font-extrabold">Government Portals ({draft.portals.length})</div>
                <div className="flex flex-wrap gap-2">
                  <select value={portalPlatform} onChange={(e) => setPortalPlatform(e.target.value as TaskPlatform)} className="rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle}>
                    {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input value={portalUser} onChange={(e) => setPortalUser(e.target.value)} placeholder="Username / ID" className="min-w-[130px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input type="password" autoComplete="new-password" value={portalPass} onChange={(e) => setPortalPass(e.target.value)} placeholder="Password" className="min-w-[120px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input value={portalExp} onChange={(e) => setPortalExp(e.target.value)} placeholder="Expiry (opt)" className="w-28 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <button type="button" onClick={handleAddPortal} className="inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-3 py-1.5 text-xs font-bold text-white">
                    <Plus size={13} /> Add
                  </button>
                </div>
                {draft.portals.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}>
                    <span><strong>{p.platform}</strong> · {p.username}</span>
                    <button type="button" onClick={() => setDraft((prev) => ({ ...prev, portals: prev.portals.filter((x) => x.id !== p.id) }))} className="text-[#dc1e2a]">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Partners */}
              <div className="rounded-xl border p-3.5 space-y-3" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="text-sm font-extrabold">Partners / Members ({draft.members.length})</div>
                <div className="flex flex-wrap gap-2">
                  <input value={memberName} onChange={(e) => setMemberName(e.target.value)} placeholder="Full Name" className="min-w-[150px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input value={memberRole} onChange={(e) => setMemberRole(e.target.value)} placeholder="Role" className="w-28 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input value={memberId} onChange={(e) => setMemberId(e.target.value)} placeholder="ID / Iqama" className="w-28 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input type="number" min="0" max="100" value={memberShare} onChange={(e) => setMemberShare(e.target.value)} placeholder="%" className="w-16 rounded-lg border px-2 py-1.5 text-xs outline-none" style={inputStyle} />
                  <button type="button" onClick={handleAddMember} className="inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-3 py-1.5 text-xs font-bold text-white">
                    <Plus size={13} /> Add
                  </button>
                </div>
                {draft.members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}>
                    <span><strong>{m.name}</strong> · {m.role} ({m.sharePercent}%)</span>
                    <button type="button" onClick={() => setDraft((prev) => ({ ...prev, members: prev.members.filter((x) => x.id !== m.id) }))} className="text-[#dc1e2a]">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 flex justify-end gap-2 border-t pt-3.5" style={{ borderColor: 'var(--border-warm)' }}>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border px-4 py-2 text-xs font-bold"
            style={{ borderColor: 'var(--border-warm)' }}
          >
            Cancel
          </button>
          <button type="submit" className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs">
            <Save size={14} /> {client ? 'Save All Changes' : 'Create Client'}
          </button>
        </div>
      </form>
    </div>
  );
};
