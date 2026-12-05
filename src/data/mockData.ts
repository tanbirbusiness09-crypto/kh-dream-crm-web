import {
  Agreement,
  AuditLogEntry,
  Client,
  ClientTask,
  Invoice,
  KhedmaSubscription,
  Quotation,
  SaudiEmployee,
  ServiceCatalogItem,
  StaffUser,
} from '../types/crm';

export const initialClients: Client[] = [
  {
    id: 'cl-1',
    clientCode: 'KHD-0101',
    name: 'Khalid Al-Mansoor',
    companyName: 'Kh Dream Company',
    arabicName: 'شركة حلم كيه اتش',
    clientType: 'Main',
    crNumber: '1010482910',
    misaNumber: '1020304455',
    licenceType: 'Service / Commercial',
    commercialActivity: 'Business Services & Corporate Consulting',
    shortAddress: 'Riyadh · Olaya District · RRRD2929',
    idIqama: '1084920112',
    dob: '1988-04-14',
    nationality: 'Saudi Arabia',
    email: 'info@khdream.sa',
    phone: '+966 50 482 9102',
    address: 'King Fahd Road, Olaya Tower, Floor 6',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    status: 'Active',
    createdAt: '2026-11-12',
    portals: [
      { id: 'p-1', platform: 'MISA', username: 'khdream_misa', password: '••••••••••', expiry: '2027-05-20' },
      { id: 'p-2', platform: 'Qiwa', username: '1010482910', password: '••••••••••', expiry: '2027-02-11' },
      { id: 'p-3', platform: 'ZATCA', username: '310482910200003', password: '••••••••••' },
    ],
    documents: [],
    members: [
      { id: 'm-1', name: 'Khalid Al-Mansoor', role: 'General Manager', idNumber: '1084920112', sharePercent: 60 },
      { id: 'm-2', name: 'KH Rahul', role: 'Managing Partner', idNumber: '2491028831', sharePercent: 40 },
    ],
  },
  {
    id: 'cl-2',
    clientCode: 'KHD-0102',
    name: 'Fahad Al-Harbi',
    companyName: 'Al-Mada Trading Est.',
    arabicName: 'مؤسسة المدى للتجارة',
    clientType: 'Main',
    crNumber: '1010773201',
    misaNumber: 'N/A (Local CR)',
    licenceType: 'Wholesale & Retail',
    commercialActivity: 'General Trading & Supply',
    shortAddress: 'Riyadh · Al Malaz · RMZD4110',
    idIqama: '1092341180',
    dob: '1991-09-02',
    nationality: 'Saudi Arabia',
    email: 'contact@almadatrading.sa',
    phone: '+966 55 918 3341',
    address: 'Al Ahsa Street, Office 12',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    status: 'Active',
    createdAt: '2026-11-28',
    portals: [
      { id: 'p-4', platform: 'Muqeem', username: 'almada_pro', password: '••••••••••' },
    ],
    documents: [],
    members: [
      { id: 'm-3', name: 'Fahad Al-Harbi', role: 'Owner', idNumber: '1092341180', sharePercent: 100 },
    ],
  },
];

export const initialAgreements: Agreement[] = [
  {
    id: 'ag-1',
    code: 'KHD-AGR-0101',
    category: 'Khedma',
    tier: 'Basic',
    clientName: 'Kh Dream Company',
    title: 'Khedma Basic Monthly PRO Retainer',
    date: '2026-12-01',
    value: 500,
    status: 'Active',
  },
];

export const initialQuotations: Quotation[] = [];

export const initialInvoices: Invoice[] = [
  {
    id: 'inv-1',
    invoiceNo: 'TMC101',
    clientId: 'cl-1',
    clientName: 'Kh Dream Company',
    issueDate: '2026-11-25',
    dueDate: '3 Dec 2026',
    total: 1500,
    paid: 0,
    status: 'Overdue',
    serviceName: 'MISA & CR Setup Consultation',
  },
];

export const initialServices: ServiceCatalogItem[] = [
  { id: 'srv-1', code: 'SRV-001', name: 'MISA Foreign Investment License', category: 'Formation', defaultPrice: 4500 },
  { id: 'srv-2', code: 'SRV-002', name: 'Commercial Registration (CR) Issuance', category: 'Formation', defaultPrice: 1200 },
  { id: 'srv-3', code: 'SRV-003', name: 'Annual CR & Chamber Renewal', category: 'Renewal', defaultPrice: 1500 },
  { id: 'srv-4', code: 'SRV-004', name: 'Qiwa & Mudad Portal Setup', category: 'Government', defaultPrice: 850 },
  { id: 'srv-5', code: 'SRV-005', name: 'ZATCA E-Invoicing Registration', category: 'Government', defaultPrice: 950 },
  { id: 'srv-6', code: 'SRV-006', name: 'Khedma Basic Monthly Retainer', category: 'Khedma', defaultPrice: 500 },
  { id: 'srv-7', code: 'SRV-007', name: 'Saudi Employee Nitaqat Placement', category: 'Saudization', defaultPrice: 2200 },
  { id: 'srv-8', code: 'SRV-008', name: 'Balady Municipal License Renewal', category: 'Other', defaultPrice: 1100 },
];

export const initialTasks: ClientTask[] = [];

export const initialSaudiEmployees: SaudiEmployee[] = [];

export const initialKhedmaSubscriptions: KhedmaSubscription[] = [
  {
    id: 'kh-1',
    clientId: 'cl-1',
    clientCode: 'KHD-0101',
    clientName: 'Kh Dream Company',
    contact: 'Khalid Al-Mansoor · +966 50 482 9102',
    plan: 'Basic',
    monthlyFee: 500,
    startDate: '2026-12-01',
    nextRenewal: '2027-01-02',
    daysLeft: 28,
    status: 'Valid',
  },
];

export const initialStaffUsers: StaffUser[] = [
  {
    id: 'st-1',
    fullName: 'KH Rahul',
    username: 'kh.admin',
    email: 'admin@khdream.sa',
    role: 'ADMIN',
    permissions: ['Full Access', 'Portal Passwords', 'Finance', 'Delete'],
    twoFA: false,
    status: 'Active',
    lastLogin: '5 Dec 2026, 14:17',
  },
];

export const initialAuditLogs: AuditLogEntry[] = [
  {
    id: 'log-1',
    time: '5 Dec 2026 · 14:17',
    event: 'Admin Login Succeeded',
    category: 'Logins',
    user: 'kh.admin',
    ipCountry: 'Riyadh, SA',
    details: 'Authenticated to KH Dream Workspace',
  },
  {
    id: 'log-2',
    time: '5 Dec 2026 · 14:10',
    event: 'Workspace Backup Verified',
    category: 'Admin & Backups',
    user: 'kh.admin',
    ipCountry: 'Riyadh, SA',
    details: 'AES-256 integrity check passed',
  },
];
