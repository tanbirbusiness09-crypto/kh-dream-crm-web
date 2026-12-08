import { PageId } from '../types/crm';

const PAGE_PERMISSION: Record<PageId, string | null> = {
  dashboard: null,
  'client-list': 'Clients',
  'client-dossier': 'Clients',
  'client-tasks': 'Tasks',
  agreements: 'Invoices',
  quotations: 'Invoices',
  'new-invoice': 'Invoices',
  invoices: 'Invoices',
  'manage-services': 'Invoices',
  saudization: 'Tasks',
  khedma: 'Tasks',
  'employee-tasks': 'Tasks',
  'staff-security': 'Admin',
  settings: 'Admin',
};

export function canAccessPage(page: PageId, permissions: string[], role: string): boolean {
  if (role === 'ADMIN') return true;
  const required = PAGE_PERMISSION[page];
  if (!required) return true;
  return permissions.includes(required);
}
