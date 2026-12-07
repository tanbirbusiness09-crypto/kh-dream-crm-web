import React, { useRef, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Camera,
  Check,
  Mail,
  Phone,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { StaffUser } from '../types/crm';
import { todayISO } from '../utils/crmHelpers';

export type Department = 'PRO' | 'Accounts' | 'Sales' | 'Support' | 'Admin';

export const DEPARTMENTS: Department[] = ['PRO', 'Accounts', 'Sales', 'Support', 'Admin'];
export const ALL_PERMISSIONS = ['Clients', 'Invoices', 'Tasks', 'Documents', 'Admin'] as const;

const AVATAR_GRADIENTS = [
  'from-[#101742] to-[#27388a]',
  'from-[#b91c28] to-[#D31D28]',
  'from-emerald-600 to-teal-700',
  'from-indigo-600 to-violet-700',
  'from-sky-600 to-blue-700',
  'from-amber-600 to-orange-700',
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getAvatarGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

export async function compressImageToDataUrl(file: File, maxSize = 220): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface EmployeeAvatarProps {
  name: string;
  avatarDataUrl?: string;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
}

export const EmployeeAvatar: React.FC<EmployeeAvatarProps> = ({
  name,
  avatarDataUrl,
  sizeClass = 'size-9',
  textClass = 'text-xs',
  roundedClass = 'rounded-xl',
}) => {
  if (avatarDataUrl) {
    return (
      <img
        src={avatarDataUrl}
        alt={name}
        className={`${sizeClass} ${roundedClass} shrink-0 object-cover ring-1 ring-black/10 dark:ring-white/15`}
      />
    );
  }
  return (
    <div
      className={`grid ${sizeClass} ${roundedClass} ${textClass} shrink-0 place-items-center bg-gradient-to-br font-black text-white shadow-xs ${getAvatarGradient(
        name
      )}`}
    >
      {getInitials(name)}
    </div>
  );
};

export interface NewStaffPayload {
  fullName: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'STAFF';
  department: Department;
  jobTitle: string;
  phone: string;
  avatarDataUrl?: string;
  employeeCode: string;
  joinedDate: string;
  permissions: string[];
}

interface AddEmployeeModalProps {
  existingStaff: StaffUser[];
  onClose: () => void;
  onSave: (payload: NewStaffPayload) => void;
}

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  existingStaff,
  onClose,
  onSave,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const nextCode = `EMP-${String(existingStaff.length + 1).padStart(3, '0')}`;
  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState<Department>('PRO');
  const [role, setRole] = useState<'ADMIN' | 'MANAGER' | 'STAFF'>('STAFF');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [employeeCode, setEmployeeCode] = useState(nextCode);
  const [joinedDate, setJoinedDate] = useState(() => todayISO());
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(undefined);
  const [permissions, setPermissions] = useState<string[]>(['Tasks', 'Documents']);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleRoleChange = (nextRole: 'ADMIN' | 'MANAGER' | 'STAFF') => {
    setRole(nextRole);
    if (nextRole === 'ADMIN') {
      setPermissions(['Clients', 'Invoices', 'Tasks', 'Documents', 'Admin']);
    } else if (nextRole === 'MANAGER') {
      setPermissions(['Clients', 'Invoices', 'Tasks', 'Documents']);
    } else {
      setPermissions(['Tasks', 'Documents']);
    }
  };

  const togglePermission = (perm: string) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handlePhotoSelect = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file, 240);
      setAvatarDataUrl(compressed);
    } catch {
      setError('Could not process image. Please try another photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      setError('Employee full name is required.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (existingStaff.some((s) => s.email.toLowerCase() === cleanEmail)) {
      setError('An employee with this email already exists.');
      return;
    }

    const baseUsername =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.+|\.+$/g, '') || 'staff';
    const uniqueUsername = existingStaff.some((s) => s.username.toLowerCase() === baseUsername)
      ? `${baseUsername}.${Math.floor(10 + Math.random() * 89)}`
      : baseUsername;

    onSave({
      fullName: cleanName,
      username: uniqueUsername,
      email: cleanEmail,
      role,
      department,
      jobTitle: jobTitle.trim() || `${department} Specialist`,
      phone: phone.trim(),
      avatarDataUrl,
      employeeCode: employeeCode.trim() || nextCode,
      joinedDate,
      permissions: permissions.length > 0 ? permissions : ['Tasks'],
    });
  };

  const inputCls =
    'w-full rounded-xl border px-3 py-2 text-xs font-semibold outline-none transition focus:border-[#1b2566] dark:focus:border-blue-400';
  const inputStyle = { borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="crm-card my-auto w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-[#101742] via-[#1b2566] to-[#232f7d] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <UserPlus size={19} />
            </span>
            <div>
              <h3 className="text-base font-extrabold tracking-tight">Add New Employee</h3>
              <p className="text-[11px] text-blue-100/80">
                Upload profile photo, assign role &amp; sync across Tasks &amp; Admin Center
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          {error && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Live Employee ID Badge + Photo Uploader */}
          <div
            className="flex flex-col items-center gap-4 rounded-2xl border p-4 sm:flex-row sm:justify-between"
            style={{
              borderColor: 'var(--border-warm)',
              background: 'linear-gradient(135deg, rgba(27,37,102,0.06), rgba(211,29,40,0.04))',
            }}
          >
            <div className="flex items-center gap-4">
              <div className="relative">
                <EmployeeAvatar
                  name={fullName || 'New Staff'}
                  avatarDataUrl={avatarDataUrl}
                  sizeClass="size-16"
                  textClass="text-lg"
                  roundedClass="rounded-2xl"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  title="Upload Photo"
                  className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full bg-[#D31D28] text-white shadow-md ring-2 ring-white transition hover:scale-105 dark:ring-slate-900"
                >
                  <Camera size={13} />
                </button>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold">
                    {fullName.trim() || 'Employee Full Name'}
                  </span>
                  <span className="rounded-full bg-[#101742] px-2 py-0.5 text-[10px] font-bold text-white">
                    {role}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {jobTitle.trim() || `${department} Specialist`} · {employeeCode || nextCode}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <BadgeCheck size={13} />
                  <span>Active Directory Profile Preview</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handlePhotoSelect(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:border-[#1b2566]"
                style={inputStyle}
              >
                <Camera size={14} className="text-[#1b2566] dark:text-blue-400" />
                {uploading ? 'Optimizing...' : avatarDataUrl ? 'Change Photo' : 'Upload Photo'}
              </button>
              {avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarDataUrl(undefined)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-2.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/50"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Form Grid */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Full Name *
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Tariq Al-Harbi"
                className={inputCls}
                style={inputStyle}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Job Title
              </label>
              <input
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g., Senior PRO Officer"
                className={inputCls}
                style={inputStyle}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Work Email *
              </label>
              <div className="relative">
                <Mail size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tariq@khdream.sa"
                  className={`${inputCls} pl-8`}
                  style={inputStyle}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Phone / WhatsApp
              </label>
              <div className="relative">
                <Phone size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+966 5X XXX XXXX"
                  className={`${inputCls} pl-8`}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className={inputCls}
                style={inputStyle}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                CRM Access Role
              </label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as 'ADMIN' | 'MANAGER' | 'STAFF')}
                className={inputCls}
                style={inputStyle}
              >
                <option value="STAFF">STAFF (Operations)</option>
                <option value="MANAGER">MANAGER (Department Lead)</option>
                <option value="ADMIN">ADMIN (Full Access)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Employee ID Code
              </label>
              <input
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="EMP-005"
                className={inputCls}
                style={inputStyle}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                Joining Date
              </label>
              <div className="relative">
                <Calendar size={13} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={joinedDate}
                  onChange={(e) => setJoinedDate(e.target.value)}
                  className={`${inputCls} pl-8`}
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Interactive Permissions Matrix */}
          <div className="rounded-xl border p-3.5" style={{ borderColor: 'var(--border-warm)' }}>
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase" style={{ color: 'var(--text-muted)' }}>
              <Shield size={13} className="text-[#1b2566] dark:text-blue-400" />
              <span>Workspace Permissions</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_PERMISSIONS.map((perm) => {
                const active = permissions.includes(perm);
                return (
                  <button
                    key={perm}
                    type="button"
                    onClick={() => togglePermission(perm)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-[#101742] bg-[#101742] text-white dark:border-blue-500 dark:bg-blue-600'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                    style={active ? undefined : inputStyle}
                  >
                    {active && <Check size={12} />}
                    {perm}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-3.5" style={{ borderColor: 'var(--border-warm)' }}>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border px-4 py-2 text-xs font-bold"
              style={{ borderColor: 'var(--border-warm)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#b91c28] to-[#D31D28] px-5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110"
            >
              <UserCheck size={14} />
              Save Employee Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
