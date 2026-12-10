export type PageId =
  | 'dashboard'
  | 'client-dossier'
  | 'client-list'
  | 'client-tasks'
  | 'agreements'
  | 'quotations'
  | 'new-invoice'
  | 'invoices'
  | 'manage-services'
  | 'saudization'
  | 'khedma'
  | 'staff-security'
  | 'employee-tasks'
  | 'settings';

export type WorkModule = 'employee-tasks';

export type AdminTab = 'profile' | 'company' | 'staff' | 'security' | 'audit' | 'backup';

export interface CompanySettings {
  companyName: string;
  crNumber: string;
  vatNumber: string;
  currency: string;
  invoicePrefix: string;
  timezone: string;
  vatEnabled?: boolean;
  showVatOnInvoice?: boolean;
  vatRate?: number;
}

export interface SecuritySettings {
  enforce2FA: boolean;
  sessionTimeout: string;
}

export interface PlanPricing {
  Basic: number;
  Standard: number;
  Premium: number;
}

export type WorkStatus = 'To Do' | 'In Progress' | 'Review' | 'Done';

export interface WorkChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface WorkItem {
  id: string;
  module: WorkModule;
  title: string;
  owner: string;
  clientName: string;
  tag: string;
  dueDate: string;
  priority: TaskPriority;
  status: WorkStatus;
  value: number;
  description?: string;
  checklist?: WorkChecklistItem[];
  createdAt?: string;
  completedAt?: string;
}

export type Language = 'en' | 'ar';

export type TaskPlatform =
  | 'MISA'
  | 'Qiwa'
  | 'Muqeem'
  | 'Mudad'
  | 'ZATCA'
  | 'Chamber'
  | 'CR'
  | 'Absher'
  | 'Gmail'
  | 'Other';

export type TaskStatus =
  | 'New'
  | 'In Progress'
  | 'Waiting'
  | 'On Hold'
  | 'Completed'
  | 'Cancelled';

export type TaskPriority = 'Urgent' | 'High' | 'Normal' | 'Low';

export interface ClientPortalCred {
  id: string;
  platform: TaskPlatform;
  username: string;
  password: string;
  /** True when the password lives encrypted in the server vault. */
  hasSecret?: boolean;
  expiry?: string;
}

export interface ClientDocument {
  id: string;
  title: string;
  category: string;
  expiryDate: string;
  daysLeft: number;
  status: 'Valid' | 'Expiring Soon' | 'Expired';
}

export interface ClientMember {
  id: string;
  name: string;
  role: string;
  idNumber: string;
  sharePercent: number;
}

export interface ClientContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
}

export interface ClientFile {
  id: string;
  name: string;
  category: string;
  size: string;
  sizeBytes?: number;
  mimeType?: string;
  storagePath?: string;
  uploadedBy?: string;
  uploadedAt: string;
  /** Legacy base64 payload kept for files uploaded before Storage support. */
  fileDataUrl?: string;
}

export type ClientActivityType =
  | 'Note'
  | 'Call'
  | 'Meeting'
  | 'Document'
  | 'File'
  | 'Portal'
  | 'Status'
  | 'System';

export interface ClientActivity {
  id: string;
  type: ClientActivityType;
  title: string;
  detail?: string;
  at: string;
  by?: string;
}

export interface Client {
  id: string;
  clientCode: string;
  name: string;
  companyName: string;
  arabicName: string;
  clientType: 'Main' | 'Khedma';
  crNumber: string;
  misaNumber: string;
  licenceType: string;
  commercialActivity: string;
  shortAddress: string;
  idIqama: string;
  dob: string;
  nationality: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  status: 'Active' | 'Pending' | 'Expired';
  accountManager?: string;
  accountManagerName?: string;
  avatarUrl?: string;
  createdAt: string;
  portals: ClientPortalCred[];
  documents: ClientDocument[];
  files?: ClientFile[];
  members: ClientMember[];
  contacts?: ClientContact[];
  activities?: ClientActivity[];
}

export interface ClientTask {
  id: string;
  title: string;
  clientId: string;
  clientName: string;
  platform: TaskPlatform;
  assignee: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  notes?: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  clientId: string;
  clientName: string;
  issueDate: string;
  dueDate: string;
  total: number;
  paid: number;
  status: 'Unpaid' | 'Partial' | 'Paid' | 'Overdue';
  serviceName?: string;
  items?: InvoiceLineItem[];
  subtotal?: number;
  vatRate?: number;
  vatAmount?: number;
  notes?: string;
}

export interface ServiceCatalogItem {
  id: string;
  code: string;
  name: string;
  category: 'Formation' | 'Renewal' | 'Government' | 'Khedma' | 'Saudization' | 'Other';
  defaultPrice: number;
}

export interface Agreement {
  id: string;
  code: string;
  category: 'Formation' | 'Khedma';
  tier: 'Basic' | 'Standard' | 'Premium';
  clientName: string;
  title: string;
  date: string;
  value: number;
  status: 'Active' | 'Expiring Soon' | 'Draft';
}

export interface Quotation {
  id: string;
  code: string;
  clientName: string;
  title: string;
  date: string;
  validUntil: string;
  total: number;
  status: 'Draft' | 'Sent' | 'Accepted';
}

export interface SaudiEmployee {
  id: string;
  name: string;
  nationalId: string;
  mobile: string;
  clientName: string;
  vendor: string;
  startDate: string;
  renewalDate: string;
  salary: number;
  status: 'Valid' | 'Near Renewal' | 'Overdue' | 'Cancelled';
}

export interface KhedmaSubscription {
  id: string;
  clientId: string;
  clientCode: string;
  clientName: string;
  contact: string;
  plan: 'Basic' | 'Standard' | 'Premium';
  monthlyFee: number;
  startDate: string;
  nextRenewal: string;
  daysLeft: number;
  status: 'Valid' | 'Due Soon' | 'Overdue' | 'Cancelled';
}

export interface StaffUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'STAFF';
  department?: 'PRO' | 'Accounts' | 'Sales' | 'Support' | 'Admin';
  jobTitle?: string;
  phone?: string;
  avatarDataUrl?: string;
  employeeCode?: string;
  joinedDate?: string;
  permissions: string[];
  twoFA: boolean;
  status: 'Active' | 'Suspended';
  lastLogin: string;
}

export interface AuditLogEntry {
  id: string;
  time: string;
  event: string;
  category: 'Logins' | 'Portal Access' | 'Admin & Backups';
  user: string;
  ipCountry: string;
  details: string;
}
