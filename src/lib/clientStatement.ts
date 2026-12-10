import { Client, CompanySettings, Invoice } from '../types/crm';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(value: number, currency: string): string {
  return `${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

/**
 * Opens a print-ready client statement (invoices, payments and outstanding
 * balance). Users can print it or save it as PDF to share with the client.
 */
export function printClientStatement(
  client: Client,
  invoices: Invoice[],
  company: CompanySettings
): void {
  const currency = company.currency || 'SAR';
  const rows = invoices.filter(
    (i) => i.clientId === client.id || i.clientName === client.companyName
  );
  const total = rows.reduce((sum, i) => sum + (Number(i.total) || 0), 0);
  const paid = rows.reduce((sum, i) => sum + (Number(i.paid) || 0), 0);
  const balance = Math.max(0, total - paid);

  const tableRows = rows.length
    ? rows
        .map((i) => {
          const rowBalance = Math.max(0, (Number(i.total) || 0) - (Number(i.paid) || 0));
          return `<tr>
            <td><strong>${escapeHtml(i.invoiceNo)}</strong></td>
            <td>${escapeHtml(i.issueDate || '')}</td>
            <td>${escapeHtml(i.dueDate || '')}</td>
            <td class="num">${money(Number(i.total) || 0, currency)}</td>
            <td class="num">${money(Number(i.paid) || 0, currency)}</td>
            <td class="num ${rowBalance > 0 ? 'due' : ''}">${money(rowBalance, currency)}</td>
            <td>${escapeHtml(i.status || '')}</td>
          </tr>`;
        })
        .join('')
    : `<tr><td colspan="7" class="empty">No invoices recorded for this client.</td></tr>`;

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Client Statement — ${escapeHtml(client.companyName)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Arial, sans-serif; margin: 0; padding: 32px; color: #16204f; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1b2566; padding-bottom: 16px; }
  .brand h1 { margin: 0; font-size: 22px; color: #1b2566; }
  .brand .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
  .doc { text-align: right; }
  .doc h2 { margin: 0; font-size: 18px; letter-spacing: 3px; color: #dc1e2a; }
  .doc .meta { font-size: 11px; color: #64748b; margin-top: 6px; }
  .grid { display: flex; gap: 40px; margin: 24px 0 18px; }
  .grid > div { flex: 1; }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; font-weight: 700; }
  .value { font-size: 13px; font-weight: 700; margin-top: 3px; }
  .value small { display: block; font-weight: 500; color: #64748b; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th { background: #1b2566; color: #fff; text-align: left; padding: 8px 10px; font-size: 10px; text-transform: uppercase; letter-spacing: .5px; }
  td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) td { background: #f8fafc; }
  td.num, th.num { text-align: right; }
  td.due { color: #dc1e2a; font-weight: 700; }
  td.empty { text-align: center; color: #94a3b8; padding: 22px; }
  .totals { display: flex; justify-content: flex-end; margin-top: 14px; }
  .totals table { width: 320px; }
  .totals td { border: 0; padding: 5px 10px; }
  .totals .grand td { background: #1b2566; color: #fff; font-weight: 700; font-size: 13px; }
  .foot { margin-top: 36px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; }
  @media print { body { padding: 12mm; } .noprint { display: none; } }
  .noprint { position: fixed; top: 16px; right: 16px; }
  .noprint button { background: #1b2566; color: #fff; border: 0; border-radius: 8px; padding: 10px 18px; font-weight: 700; cursor: pointer; }
</style>
</head>
<body>
  <div class="noprint"><button onclick="window.print()">Print / Save as PDF</button></div>
  <div class="head">
    <div class="brand">
      <h1>${escapeHtml(company.companyName || 'KH Dream')}</h1>
      <div class="sub">
        CR ${escapeHtml(company.crNumber || '—')}${company.vatNumber ? ` · VAT ${escapeHtml(company.vatNumber)}` : ''}<br/>
        Riyadh, Saudi Arabia
      </div>
    </div>
    <div class="doc">
      <h2>STATEMENT</h2>
      <div class="meta">
        Date: ${new Date().toLocaleDateString('en-GB')}<br/>
        Client code: ${escapeHtml(client.clientCode)}
      </div>
    </div>
  </div>

  <div class="grid">
    <div>
      <div class="label">Client</div>
      <div class="value">
        ${escapeHtml(client.companyName)}
        <small>${escapeHtml(client.arabicName || '')}</small>
        <small>${escapeHtml(client.address || client.city || '')}</small>
      </div>
    </div>
    <div>
      <div class="label">Contact</div>
      <div class="value">
        ${escapeHtml(client.name || '—')}
        <small>${escapeHtml(client.phone || '')}</small>
        <small>${escapeHtml(client.email || '')}</small>
      </div>
    </div>
    <div>
      <div class="label">Account Manager</div>
      <div class="value">
        ${escapeHtml(client.accountManagerName || client.accountManager || 'Unassigned')}
        <small>CR ${escapeHtml(client.crNumber || '—')}</small>
        <small>${escapeHtml(client.misaNumber ? `MISA ${client.misaNumber}` : '')}</small>
      </div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Invoice</th><th>Issued</th><th>Due</th>
        <th class="num">Total</th><th class="num">Paid</th><th class="num">Balance</th><th>Status</th>
      </tr>
    </thead>
    <tbody>${tableRows}</tbody>
  </table>

  <div class="totals">
    <table>
      <tr><td>Total invoiced</td><td class="num">${money(total, currency)}</td></tr>
      <tr><td>Total received</td><td class="num">${money(paid, currency)}</td></tr>
      <tr class="grand"><td>Outstanding balance</td><td class="num">${money(balance, currency)}</td></tr>
    </table>
  </div>

  <div class="foot">
    <span>This statement is generated from the KH Dream CRM client ledger.</span>
    <span>${escapeHtml(client.companyName)} · ${escapeHtml(client.clientCode)}</span>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=980,height=760');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

/** Short plain-text statement summary for WhatsApp / email. */
export function buildStatementSummary(
  client: Client,
  invoices: Invoice[],
  company: CompanySettings
): string {
  const currency = company.currency || 'SAR';
  const rows = invoices.filter(
    (i) => i.clientId === client.id || i.clientName === client.companyName
  );
  const total = rows.reduce((sum, i) => sum + (Number(i.total) || 0), 0);
  const paid = rows.reduce((sum, i) => sum + (Number(i.paid) || 0), 0);
  const balance = Math.max(0, total - paid);
  return [
    `${client.companyName} — Statement of Account`,
    `Client code: ${client.clientCode}`,
    `Invoices: ${rows.length}`,
    `Total invoiced: ${money(total, currency)}`,
    `Total received: ${money(paid, currency)}`,
    `Outstanding balance: ${money(balance, currency)}`,
    '',
    `${company.companyName || 'KH Dream'} · CR ${company.crNumber || '—'}`,
  ].join('\n');
}

function whatsappNumber(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('966')) return digits;
  if (digits.startsWith('0')) return `966${digits.slice(1)}`;
  return digits.length === 9 ? `966${digits}` : digits;
}

/** Opens WhatsApp (or email) with the statement summary prewritten. */
export function shareClientStatement(
  client: Client,
  invoices: Invoice[],
  company: CompanySettings,
  channel: 'whatsapp' | 'email' = 'whatsapp'
): boolean {
  const text = buildStatementSummary(client, invoices, company);
  if (channel === 'email') {
    if (!client.email) return false;
    const subject = encodeURIComponent(`Statement of Account — ${client.companyName}`);
    window.open(`mailto:${client.email}?subject=${subject}&body=${encodeURIComponent(text)}`, '_blank');
    return true;
  }
  const number = whatsappNumber(client.phone);
  if (!number) return false;
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, '_blank');
  return true;
}

