import React, { useEffect, useState } from 'react';
import {
  Building2,
  Download,
  FileText,
  Globe,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Client,
  ClientContact,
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
import { setPortalSecret } from '../lib/portalSecrets';
import { ClientAvatar } from './ClientAvatar';

type EditorTab = 'identity' | 'legal' | 'contact' | 'docs' | 'portals';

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
  allClients?: Client[];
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
    contacts: [],
  };
}

export const ClientEditorModal: React.FC<ClientEditorModalProps> = ({
  open,
  client,
  nextClientCode,
  staffUsers = [],
  allClients = [],
  currentUserEmail,
  currentUserName,
  onClose,
  onSave,
}) => {
  const [tab, setTab] = useState<EditorTab>('identity');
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
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab('identity');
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

  const handleAddPortal = async () => {
    if (!portalUser.trim()) return;
    const id = `p-${Date.now()}`;
    const password = portalPass.trim();
    let hasSecret = false;
    if (password) {
      const saved = await setPortalSecret(client?.clientCode ?? nextClientCode, id, password);
      if (!saved.ok) {
        setErrorMsg(saved.error ?? 'Could not store the portal password securely.');
        return;
      }
      hasSecret = true;
    }
    const nextPortal: ClientPortalCred = {
      id,
      platform: portalPlatform,
      username: portalUser.trim(),
      password: '',
      hasSecret,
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

  const handleAddContact = () => {
    if (!contactName.trim()) return;
    const next: ClientContact = {
      id: `ct-${Date.now()}`,
      name: contactName.trim(),
      role: contactRole.trim() || 'Contact',
      phone: contactPhone.trim(),
      email: contactEmail.trim(),
    };
    setDraft((prev) => ({ ...prev, contacts: [...(prev.contacts ?? []), next] }));
    setContactName('');
    setContactRole('');
    setContactPhone('');
    setContactEmail('');
  };

  const normalizePhone = (value: string) =>
    value.replace(/[\s\-()]/g, '').replace(/^\+?966/, '').replace(/^0/, '');
  const digitsOnly = (value: string) => value.replace(/\D/g, '');

  const validateDraft = (): { tab: EditorTab; message: string } | null => {
    if (!draft.companyName.trim()) {
      return { tab: 'identity', message: 'Company Name is required.' };
    }
    const cr = digitsOnly(draft.crNumber);
    if (draft.crNumber.trim() && cr.length !== 10) {
      return { tab: 'legal', message: 'CR Number must be exactly 10 digits.' };
    }
    const iqama = digitsOnly(draft.idIqama);
    if (draft.idIqama.trim() && iqama.length !== 10) {
      return { tab: 'contact', message: 'ID / Iqama must be exactly 10 digits.' };
    }
    const phone = normalizePhone(draft.phone);
    if (draft.phone.trim() && !/^5\d{8}$/.test(phone)) {
      return { tab: 'contact', message: 'Mobile must be a Saudi number like +966 50 000 0000.' };
    }
    if (draft.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      return { tab: 'contact', message: 'Email address is not valid.' };
    }
    return null;
  };

  const findDuplicate = (): Client | null => {
    const selfId = client?.id;
    const cr = digitsOnly(draft.crNumber);
    const email = draft.email.trim().toLowerCase();
    const phone = normalizePhone(draft.phone);
    return (
      allClients.find((c) => {
        if (c.id === selfId) return false;
        if (cr && digitsOnly(c.crNumber) === cr) return true;
        if (email && (c.email ?? '').trim().toLowerCase() === email) return true;
        if (phone && normalizePhone(c.phone ?? '') === phone) return true;
        return false;
      }) ?? null
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = validateDraft();
    if (invalid) {
      setTab(invalid.tab);
      setErrorMsg(invalid.message);
      return;
    }
    const duplicate = findDuplicate();
    if (duplicate) {
      const proceed = window.confirm(
        `Possible duplicate client:\n${duplicate.companyName} (${duplicate.clientCode})\nCR: ${duplicate.crNumber} · ${duplicate.phone}\n\nSave anyway?`
      );
      if (!proceed) {
        setErrorMsg(`A similar client already exists: ${duplicate.companyName} (${duplicate.clientCode}).`);
        return;
      }
    }
    setErrorMsg(null);
    const ok = onSave(
      {
        ...draft,
        companyName: draft.companyName.trim(),
        arabicName: draft.arabicName.trim() || draft.companyName.trim(),
        name: draft.name.trim() || 'Authorized Representative',
        crNumber: draft.crNumber.trim() || '1010990011',
        misaNumber: draft.misaNumber.trim() || '10293847',
        contacts: draft.contacts ?? [],
      },
      client?.id
    );
    if (ok) onClose();
    else setErrorMsg('Could not save client changes (storage limit reached).');
  };

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'identity', label: '1. Identity', icon: <Building2 size={14} /> },
    { id: 'legal', label: '2. Legal & KYC', icon: <ShieldCheck size={14} /> },
    { id: 'contact', label: '3. Contacts', icon: <Users size={14} /> },
    { id: 'docs', label: '4. Documents', icon: <FileText size={14} /> },
    { id: 'portals', label: '5. Portals & Team', icon: <Globe size={14} /> },
  ];

  const stepIndex = tabs.findIndex((t) => t.id === tab);
  const isLastStep = stepIndex === tabs.length - 1;

  const goNext = () => {
    if (tab === 'identity' && !draft.companyName.trim()) {
      setErrorMsg('Company Name is required to continue.');
      return;
    }
    setErrorMsg(null);
    const next = tabs[stepIndex + 1];
    if (next) setTab(next.id);
  };

  const goBack = () => {
    setErrorMsg(null);
    const prev = tabs[stepIndex - 1];
    if (prev) setTab(prev.id);
  };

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
          {tab === 'identity' && (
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
              </div>
            </>
          )}

          {tab === 'legal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>CR Number</label>
                  <input value={draft.crNumber} onChange={(e) => setDraft({ ...draft, crNumber: e.target.value })} placeholder="1010552211" className={inputCls} style={inputStyle} />
                  <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>10 digits</div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>MISA Number</label>
                  <input value={draft.misaNumber} onChange={(e) => setDraft({ ...draft, misaNumber: e.target.value })} placeholder="10293847" className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Licence Type</label>
                  <input value={draft.licenceType} onChange={(e) => setDraft({ ...draft, licenceType: e.target.value })} className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Commercial Activity</label>
                  <input value={draft.commercialActivity} onChange={(e) => setDraft({ ...draft, commercialActivity: e.target.value })} className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Short Address</label>
                  <input value={draft.shortAddress} onChange={(e) => setDraft({ ...draft, shortAddress: e.target.value })} className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>City</label>
                  <input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Country</label>
                  <input value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} className={inputCls} style={inputStyle} />
                </div>
              </div>
            </div>
          )}

          {tab === 'contact' && (
            <div className="space-y-4">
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

              <div className="rounded-xl border p-3.5 space-y-3" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="text-sm font-extrabold">Additional Contacts ({(draft.contacts ?? []).length})</div>
                <div className="flex flex-wrap gap-2">
                  <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Full Name" className="min-w-[140px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input value={contactRole} onChange={(e) => setContactRole(e.target.value)} placeholder="Role (e.g. Accountant)" className="w-40 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+966 5X XXX XXXX" className="w-40 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Email" className="w-44 rounded-lg border px-2.5 py-1.5 text-xs outline-none" style={inputStyle} />
                  <button type="button" onClick={handleAddContact} className="inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-3 py-1.5 text-xs font-bold text-white">
                    <Plus size={13} /> Add
                  </button>
                </div>
                {(draft.contacts ?? []).length > 0 && (
                  <div className="space-y-1.5">
                    {(draft.contacts ?? []).map((ct) => (
                      <div key={ct.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}>
                        <span>
                          <strong>{ct.name}</strong> · {ct.role}
                          {ct.phone ? ` · ${ct.phone}` : ''}
                          {ct.email ? ` · ${ct.email}` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, contacts: (prev.contacts ?? []).filter((x) => x.id !== ct.id) }))}
                          className="text-[#dc1e2a] hover:opacity-75"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
              {/* Assignment */}
              <div className="rounded-xl border p-3.5 space-y-2" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="text-sm font-extrabold">Account Manager</div>
                <div className="flex flex-wrap items-center gap-2">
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
                    className="min-w-[220px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none"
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
                      className="shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold hover:border-[#1b2566]"
                      style={{ borderColor: 'var(--border-warm)' }}
                    >
                      Assign to me
                    </button>
                  )}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Employee responsible for this client. Staff only see their own clients.
                </div>
              </div>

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
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5" style={{ borderColor: 'var(--border-warm)' }}>
          <div className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
            Step {stepIndex + 1} of {tabs.length} · {tabs[stepIndex]?.label}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border px-4 py-2 text-xs font-bold"
              style={{ borderColor: 'var(--border-warm)' }}
            >
              Cancel
            </button>
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={goBack}
                className="rounded-xl border px-4 py-2 text-xs font-bold hover:border-[#1b2566]"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                Back
              </button>
            )}
            {!isLastStep ? (
              <button
                type="button"
                onClick={goNext}
                className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs"
              >
                Next
              </button>
            ) : (
              <button type="submit" className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs">
                <Save size={14} /> {client ? 'Save All Changes' : 'Create Client'}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
