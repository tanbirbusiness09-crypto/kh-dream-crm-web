import type { Agreement, Client, ClientTask, Invoice, Quotation } from '../types/crm';
import { todayRiyadhISO } from '../utils/crmHelpers';

const today = todayRiyadhISO();
function dateFromToday(offset: number): string {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function weeklyDemoDates(counts: number[]): string[] {
  return counts.flatMap((count, week) =>
    Array.from({ length: count }, (_, index) => dateFromToday(-41 + week * 7 + index % 7))
  );
}

const clientDates = weeklyDemoDates([1, 2, 3, 4, 6, 8]);
const agreementDates = weeklyDemoDates([1, 2, 3, 2, 3, 5]);
const quotationDates = weeklyDemoDates([1, 1, 2, 2, 3, 3]);
const invoiceDates = weeklyDemoDates([1, 2, 2, 4, 4, 7]);

const companyNames = [
  'Cedar Gate Trading', 'Palmline Logistics', 'Red Dune Consulting', 'Oasis Desk Services',
  'Horizon Workshop', 'Blue Harbor Supply', 'Sandstone Retail', 'Noura Studio',
  'Wadi Tech Solutions', 'Atlas Catering', 'Mosaic Facilities', 'Saffron Imports',
  'Silver Acacia Group', 'Northstar Warehousing', 'Gulf Foundry', 'Amberline Education',
  'Jasmine Property Care', 'Crescent Procurement', 'Falcon Market', 'Juniper Media',
  'Alma Fleet Services', 'Terrace Hospitality', 'Meridian Contracting', 'Pearl Business Center',
];

const documentOffsets = [0, 5, -1, -2, -4, 9, 12, 17, 21, 32, 46, 75, 95];
const documentTitles = ['Trade licence renewal', 'Commercial registration', 'Chamber membership', 'Municipal permit', 'Establishment licence'];

const clients: Client[] = companyNames.map((companyName, index) => {
  const daysLeft = documentOffsets[index];
  return {
    id: `demo-client-${index + 1}`,
    clientCode: `DEMO-CL-${String(index + 1).padStart(3, '0')}`,
    name: 'Demo Company Contact',
    companyName,
    arabicName: '',
    clientType: index % 3 === 0 ? 'Khedma' : 'Main',
    crNumber: `100000${String(index + 1).padStart(4, '0')}`,
    misaNumber: '',
    licenceType: 'Commercial',
    commercialActivity: 'Business services',
    shortAddress: 'Riyadh',
    idIqama: '',
    dob: '',
    nationality: '',
    email: `demo-client-${index + 1}@example.com`,
    phone: '',
    address: 'Riyadh',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    status: index < 18 ? 'Active' : 'Pending',
    createdAt: clientDates[index],
    portals: [],
    members: [],
    documents: daysLeft === undefined ? [] : [{
      id: `demo-doc-${index + 1}`,
      title: documentTitles[index % documentTitles.length],
      category: 'Licence',
      expiryDate: dateFromToday(daysLeft),
      daysLeft,
      status: daysLeft < 0 ? 'Expired' : daysLeft <= 60 ? 'Expiring Soon' : 'Valid',
    }],
  };
});

const agreements: Agreement[] = clients.slice(0, 16).map((client, index) => ({
  id: `demo-agreement-${index + 1}`,
  code: `DEMO-AGR-${index + 1}`,
  category: 'Khedma',
  tier: 'Standard',
  clientName: client.companyName,
  title: 'Business services agreement',
  date: agreementDates[index],
  value: 950,
  status: index < 10 ? 'Active' : index < 13 ? 'Expiring Soon' : 'Draft',
}));

const quotations: Quotation[] = clients.slice(0, 12).map((client, index) => ({
  id: `demo-quotation-${index + 1}`,
  code: `DEMO-QT-${index + 1}`,
  clientName: client.companyName,
  title: 'Registration and renewal proposal',
  date: quotationDates[index],
  validUntil: dateFromToday(14 + index),
  total: 1100 + index * 200,
  status: index < 3 ? 'Draft' : index < 8 ? 'Sent' : 'Accepted',
}));

const invoices: Invoice[] = clients.slice(0, 20).map((client, index) => {
  const total = index < 3 ? 1000 : 1500;
  return {
    id: `demo-invoice-${index + 1}`,
    invoiceNo: `DEMO-INV-${index + 1}`,
    clientId: client.id,
    clientName: client.companyName,
    issueDate: invoiceDates[index],
    dueDate: dateFromToday(index < 3 ? -index - 1 : 7 + index),
    total,
    paid: index < 3 ? 0 : index === 3 ? 250 : total,
    status: index < 3 ? 'Overdue' : index === 3 ? 'Partial' : 'Paid',
    serviceName: 'Business operations support',
  };
});

const taskTitles = [
  'Review client documents', 'Confirm renewal requirements', 'Send agreement for signature', 'Prepare registration checklist',
  'Check licence application status', 'Review portal access', 'Confirm payment with client', 'Update company address',
  'Prepare monthly activity summary', 'File trade licence application', 'Verify company details', 'Send renewal reminder',
  'Book onboarding call', 'Review application feedback', 'Send invoice copy', 'Confirm document handover',
  'Record signed agreement', 'Submit portal registration', 'Verify invoice payment', 'Update contact list',
  'Check company profile', 'Prepare draft quotation', 'Record onboarding notes', 'Confirm application receipt',
  'Send services checklist', 'Collect registration documents', 'Update case tracker', 'Review submitted quotation',
  'Archive previous agreement', 'Complete document review',
];
const upcomingOffsets = [0, 3, 6, 9, 12, 16, 19, 24, 27, 4, 7, 10, 14, 18, 22, 26];
const tasks: ClientTask[] = taskTitles.map((title, index) => {
  const client = clients[index % clients.length];
  return {
    id: `demo-task-${index + 1}`,
    title,
    clientId: client.id,
    clientName: client.companyName,
    platform: index % 3 === 0 ? 'CR' : 'Other',
    assignee: 'Demo Team',
    dueDate: dateFromToday(upcomingOffsets[index] ?? 14 - index),
    priority: index % 5 === 0 ? 'High' : 'Normal',
    status: index < 5 ? 'New' : index < 13 ? 'In Progress' : index < 16 ? 'Waiting' : 'Completed',
  };
});

export const dashboardDemoData = { clients, agreements, quotations, invoices, tasks };
