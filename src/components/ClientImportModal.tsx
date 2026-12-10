import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';
import { Client, StaffUser } from '../types/crm';
import { nextSequentialCode, todayISO } from '../utils/crmHelpers';

interface ClientImportModalProps {
  open: boolean;
  existingClients: Client[];
  staffUsers?: StaffUser[];
  onClose: () => void;
  onImport: (clients: Client[]) => void;
}

type ImportField =
  | 'companyName'
  | 'arabicName'
  | 'name'
  | 'phone'
  | 'email'
  | 'crNumber'
  | 'misaNumber'
  | 'city'
  | 'address'
  | 'clientType'
  | 'status'
  | 'accountManagerName';

const FIELDS: { key: ImportField; label: string; synonyms: string[] }[] = [
  { key: 'companyName', label: 'Company Name *', synonyms: ['company name', 'company', 'client name', 'client', 'اسم الشركة', 'الشركة'] },
  { key: 'arabicName', label: 'Arabic Name', synonyms: ['arabic name', 'arabic', 'الاسم العربي'] },
  { key: 'name', label: 'Contact Person', synonyms: ['contact person', 'contact', 'contact name', 'owner', 'name'] },
  { key: 'phone', label: 'Mobile', synonyms: ['mobile', 'phone', 'phone number', 'mobile number', 'جوال'] },
  { key: 'email', label: 'Email', synonyms: ['email', 'e-mail', 'البريد'] },
  { key: 'crNumber', label: 'CR Number', synonyms: ['cr', 'cr number', 'cr no', 'commercial registration'] },
  { key: 'misaNumber', label: 'MISA Number', synonyms: ['misa', 'misa number', 'misa no'] },
  { key: 'city', label: 'City', synonyms: ['city', 'المدينة'] },
  { key: 'address', label: 'Address', synonyms: ['address', 'العنوان'] },
  { key: 'clientType', label: 'Client Type', synonyms: ['type', 'client type', 'نوع'] },
  { key: 'status', label: 'Status', synonyms: ['status', 'الحالة'] },
  { key: 'accountManagerName', label: 'Account Manager', synonyms: ['manager', 'account manager', 'employee', 'assignee'] },
];

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[_\s]+/g, ' ');
}

/** Minimal RFC-4180 style CSV parser (quotes, escaped quotes, CRLF). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

const blankClient = (): Omit<Client, 'id' | 'clientCode' | 'createdAt'> => ({
  companyName: '',
  arabicName: '',
  name: '',
  clientType: 'Main',
  status: 'Active',
  crNumber: '',
  misaNumber: '',
  licenceType: '100% Foreign Investment (Service)',
  commercialActivity: '',
  shortAddress: '',
  idIqama: '',
  dob: '',
  nationality: 'Saudi Arabia',
  email: '',
  phone: '',
  address: '',
  city: 'Riyadh',
  country: 'Saudi Arabia',
  portals: [],
  documents: [],
  files: [],
  members: [],
  contacts: [],
  activities: [],
});

export const ClientImportModal: React.FC<ClientImportModalProps> = ({
  open,
  existingClients,
  staffUsers = [],
  onClose,
  onImport,
}) => {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [mapping, setMapping] = useState<Record<ImportField, number>>({} as Record<ImportField, number>);
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => parseCsv(rawText), [rawText]);
  const headers = parsed[0] ?? [];
  const dataRows = parsed.slice(1);

  const applyAutoMapping = (headerRow: string[]) => {
    const normalized = headerRow.map(normalizeHeader);
    const next = {} as Record<ImportField, number>;
    FIELDS.forEach((field) => {
      const index = normalized.findIndex((h) =>
        field.synonyms.some((s) => h === s || h.includes(s))
      );
      next[field.key] = index;
    });
    setMapping(next);
  };

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setError(null);
    const text = await file.text();
    setRawText(text);
    setFileName(file.name);
    const rows = parseCsv(text);
    applyAutoMapping(rows[0] ?? []);
  };

  const handlePaste = (text: string) => {
    setRawText(text);
    setFileName('');
    setError(null);
    const rows = parseCsv(text);
    if (rows.length > 0) applyAutoMapping(rows[0]);
  };

  const handleImport = () => {
    if (parsed.length < 2) {
      setError('No data rows found. Paste CSV content with a header row first.');
      return;
    }
    if (mapping.companyName === undefined || mapping.companyName < 0) {
      setError('Please map the Company Name column.');
      return;
    }

    const valueOf = (row: string[], key: ImportField): string => {
      const idx = mapping[key];
      if (idx === undefined || idx < 0) return '';
      return (row[idx] ?? '').trim();
    };

    const existingCodes = existingClients.map((c) => c.clientCode);
    const existingCr = new Set(existingClients.map((c) => c.crNumber.replace(/\D/g, '')).filter(Boolean));
    const existingEmail = new Set(existingClients.map((c) => c.email.trim().toLowerCase()).filter(Boolean));
    const existingPhone = new Set(
      existingClients.map((c) => c.phone.replace(/[\s\-()]/g, '').replace(/^\+?966/, '').replace(/^0/, '')).filter(Boolean)
    );

    const toCreate: Client[] = [];
    let skipped = 0;

    dataRows.forEach((row, i) => {
      const companyName = valueOf(row, 'companyName');
      if (!companyName) {
        skipped += 1;
        return;
      }
      const cr = valueOf(row, 'crNumber').replace(/\D/g, '');
      const email = valueOf(row, 'email').toLowerCase();
      const phone = valueOf(row, 'phone').replace(/[\s\-()]/g, '').replace(/^\+?966/, '').replace(/^0/, '');

      if (
        (cr && existingCr.has(cr)) ||
        (email && existingEmail.has(email)) ||
        (phone && existingPhone.has(phone))
      ) {
        skipped += 1;
        return;
      }

      const typeRaw = valueOf(row, 'clientType').toLowerCase();
      const statusRaw = valueOf(row, 'status').toLowerCase();
      const managerRaw = valueOf(row, 'accountManagerName').toLowerCase();
      const manager = staffUsers.find(
        (s) => s.email.toLowerCase() === managerRaw || s.fullName.toLowerCase() === managerRaw
      );

      const code = nextSequentialCode('KHD-', [...existingCodes, ...toCreate.map((c) => c.clientCode)], 101, 4);

      toCreate.push({
        ...blankClient(),
        id: `c-import-${Date.now()}-${i}`,
        clientCode: code,
        createdAt: todayISO(),
        companyName,
        arabicName: valueOf(row, 'arabicName') || companyName,
        name: valueOf(row, 'name') || 'Authorized Representative',
        phone: valueOf(row, 'phone'),
        email: valueOf(row, 'email'),
        crNumber: cr,
        misaNumber: valueOf(row, 'misaNumber'),
        city: valueOf(row, 'city') || 'Riyadh',
        address: valueOf(row, 'address'),
        clientType: typeRaw.includes('khedma') ? 'Khedma' : 'Main',
        status: statusRaw.includes('pending') ? 'Pending' : statusRaw.includes('expired') ? 'Expired' : 'Active',
        accountManager: manager?.email ?? '',
        accountManagerName: manager?.fullName ?? '',
      });

      if (cr) existingCr.add(cr);
      if (email) existingEmail.add(email);
      if (phone) existingPhone.add(phone);
    });

    if (toCreate.length === 0) {
      setError(`No new clients imported. ${skipped} row(s) were empty or duplicates.`);
      return;
    }

    onImport(toCreate);
    setRawText('');
    setFileName('');
    setError(null);
    onClose();
  };

  if (!open) return null;

  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="crm-card flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b pb-3.5" style={{ borderColor: 'var(--border-warm)' }}>
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold sm:text-xl">
              <FileSpreadsheet size={18} className="text-[#1b2566] dark:text-blue-300" /> Import Clients
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              Upload a CSV exported from Excel or Google Sheets, or paste the rows directly.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10">
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
          <div className="flex flex-wrap items-center gap-2">
            <label className="brand-cta inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs">
              <Upload size={14} /> Choose CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  handleFile(e.target.files?.[0] ?? null);
                  e.target.value = '';
                }}
              />
            </label>
            {fileName && (
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-600">
                {fileName}
              </span>
            )}
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Google Sheets → File → Download → Comma-separated values (.csv)
            </span>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => handlePaste(e.target.value)}
            placeholder={'companyName,contactPerson,mobile,email,crNumber,manager\nKh Dream Co,Khalid,+966500000000,client@company.sa,1010552211,arafat@khdream.net'}
            rows={5}
            className="w-full rounded-xl border px-3 py-2 font-mono text-xs outline-none"
            style={inputStyle}
          />

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-400/40 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-300">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}

          {headers.length > 0 && (
            <>
              <div className="rounded-xl border p-3.5" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <div className="mb-2 text-sm font-extrabold">Column mapping</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {FIELDS.map((field) => (
                    <label key={field.key} className="flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="truncate">{field.label}</span>
                      <select
                        value={mapping[field.key] ?? -1}
                        onChange={(e) => setMapping((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))}
                        className="w-36 rounded-lg border px-2 py-1 text-xs outline-none"
                        style={inputStyle}
                      >
                        <option value={-1}>— skip —</option>
                        {headers.map((h, idx) => (
                          <option key={`${field.key}-${idx}`} value={idx}>{h || `Column ${idx + 1}`}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border p-3.5" style={{ borderColor: 'var(--border-warm)' }}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-extrabold">Preview</div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {dataRows.length} data row(s) · duplicates will be skipped automatically
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                        {headers.map((h, idx) => (
                          <th key={`${h}-${idx}`} className="px-2 py-1.5 text-start font-bold">{h || `Column ${idx + 1}`}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {dataRows.slice(0, 5).map((row, rowIdx) => (
                        <tr key={rowIdx} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                          {headers.map((_, idx) => (
                            <td key={idx} className="max-w-[180px] truncate px-2 py-1.5">{row[idx] ?? ''}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5" style={{ borderColor: 'var(--border-warm)' }}>
          <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            <CheckCircle2 size={14} className="text-emerald-500" /> Match by CR / email / phone to avoid duplicates
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 text-xs font-bold" style={{ borderColor: 'var(--border-warm)' }}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImport}
              disabled={parsed.length < 2}
              className={`brand-cta inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs ${parsed.length < 2 ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <Upload size={14} /> Import {Math.max(0, dataRows.length)} row(s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
