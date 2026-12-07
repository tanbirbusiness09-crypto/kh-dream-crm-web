import React, { useEffect, useState } from 'react';
import { Building2, Check, Percent, Save, Settings } from 'lucide-react';
import { CompanySettings } from '../types/crm';

interface SettingsViewProps {
  companySettings: CompanySettings;
  onUpdateCompanySettings: (next: CompanySettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  companySettings,
  onUpdateCompanySettings,
}) => {
  const [vatEnabled, setVatEnabled] = useState(companySettings.vatEnabled ?? true);
  const [showVatOnInvoice, setShowVatOnInvoice] = useState(companySettings.showVatOnInvoice ?? true);
  const [vatRate, setVatRate] = useState(String(companySettings.vatRate ?? 15));

  const [companyName, setCompanyName] = useState(companySettings.companyName);
  const [crNumber, setCrNumber] = useState(companySettings.crNumber);
  const [vatNumber, setVatNumber] = useState(companySettings.vatNumber);
  const [currency, setCurrency] = useState(companySettings.currency);
  const [invoicePrefix, setInvoicePrefix] = useState(companySettings.invoicePrefix);
  const [timezone, setTimezone] = useState(companySettings.timezone);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setVatEnabled(companySettings.vatEnabled ?? true);
    setShowVatOnInvoice(companySettings.showVatOnInvoice ?? true);
    setVatRate(String(companySettings.vatRate ?? 15));
    setCompanyName(companySettings.companyName);
    setCrNumber(companySettings.crNumber);
    setVatNumber(companySettings.vatNumber);
    setCurrency(companySettings.currency);
    setInvoicePrefix(companySettings.invoicePrefix);
    setTimezone(companySettings.timezone);
  }, [companySettings]);

  const parsedRate = Math.min(100, Math.max(0, Number(vatRate) || 0));
  const sampleSubtotal = 1000;
  const sampleVat = vatEnabled ? Number(((sampleSubtotal * parsedRate) / 100).toFixed(2)) : 0;
  const sampleTotal = sampleSubtotal + sampleVat;

  const persist = (overrides?: Partial<CompanySettings>) => {
    onUpdateCompanySettings({
      companyName: companyName.trim() || companySettings.companyName,
      crNumber: crNumber.trim() || companySettings.crNumber,
      vatNumber: vatNumber.trim() || companySettings.vatNumber,
      currency: currency.trim() || 'SAR',
      invoicePrefix: invoicePrefix.trim() || 'TMC',
      timezone,
      vatEnabled,
      showVatOnInvoice,
      vatRate: parsedRate,
      ...overrides,
    });
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2200);
  };

  const inputCls =
    'w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none focus:border-[#1b2566] dark:focus:border-blue-400';
  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[24px] font-bold">
            <Settings size={22} className="text-[#dc1e2a]" /> Settings &amp; VAT Configuration
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Enable or disable VAT, control invoice VAT visibility &amp; percentage, and manage company billing defaults
          </p>
        </div>

        {savedBanner && (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
            <Check size={14} /> Settings Saved!
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* VAT Configuration Card */}
        <div className="crm-card space-y-5 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-warm)' }}>
            <Percent size={18} className="text-[#dc1e2a]" />
            <h2 className="text-base font-extrabold">VAT &amp; Tax Settings</h2>
          </div>

          {/* Toggle 1: Enable VAT System */}
          <div
            className="flex items-center justify-between gap-4 rounded-xl border p-4"
            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
          >
            <div>
              <div className="text-sm font-extrabold">Enable VAT System</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Automatically apply VAT when creating new invoices &amp; converting quotations
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={vatEnabled}
              onClick={() => {
                const next = !vatEnabled;
                setVatEnabled(next);
                persist({ vatEnabled: next });
              }}
              className={`relative flex h-7 w-13 shrink-0 items-center rounded-full p-1 transition-colors ${
                vatEnabled ? 'bg-[#1b2566]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`size-5 rounded-full bg-white shadow-sm transition-transform ${
                  vatEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Toggle 2: Show VAT on Invoices / Print */}
          <div
            className="flex items-center justify-between gap-4 rounded-xl border p-4"
            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
          >
            <div>
              <div className="text-sm font-extrabold">Show VAT on A4 &amp; POS Invoices</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Display the VAT breakdown line on printed &amp; previewed invoices
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showVatOnInvoice}
              onClick={() => {
                const next = !showVatOnInvoice;
                setShowVatOnInvoice(next);
                persist({ showVatOnInvoice: next });
              }}
              className={`relative flex h-7 w-13 shrink-0 items-center rounded-full p-1 transition-colors ${
                showVatOnInvoice ? 'bg-[#dc1e2a]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`size-5 rounded-full bg-white shadow-sm transition-transform ${
                  showVatOnInvoice ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* VAT Percentage */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              VAT Percentage (%)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={vatRate}
                onChange={(e) => setVatRate(e.target.value)}
                className="w-28 rounded-xl border px-3 py-2 text-sm font-extrabold outline-none"
                style={inputStyle}
              />
              {[0, 5, 15, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setVatRate(String(preset));
                    persist({ vatRate: preset });
                  }}
                  className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                    parsedRate === preset ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={parsedRate !== preset ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          {/* Live Sample Calculation */}
          <div
            className="rounded-xl border p-3.5 text-xs space-y-1.5"
            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
          >
            <div className="font-extrabold uppercase" style={{ color: 'var(--text-muted)' }}>
              Sample Invoice Calculation
            </div>
            <div className="flex justify-between">
              <span>Subtotal</span>
              <strong className="tabular-nums">{sampleSubtotal.toFixed(2)} {currency}</strong>
            </div>
            {vatEnabled && showVatOnInvoice && (
              <div className="flex justify-between">
                <span>VAT ({parsedRate}%)</span>
                <strong className="tabular-nums">{sampleVat.toFixed(2)} {currency}</strong>
              </div>
            )}
            <div className="flex justify-between border-t pt-1.5 text-sm font-black" style={{ borderColor: 'var(--border-warm)' }}>
              <span>Grand Total</span>
              <span className="text-[#dc1e2a] tabular-nums">{sampleTotal.toFixed(2)} {currency}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => persist()}
            className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Save size={14} /> Save VAT Settings
          </button>
        </div>

        {/* Company Billing Defaults */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            persist();
          }}
          className="crm-card space-y-4 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-warm)' }}>
            <Building2 size={18} className="text-[#1b2566] dark:text-blue-400" />
            <h2 className="text-base font-extrabold">Company &amp; Invoice Defaults</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Company Legal Name</label>
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>CR Number</label>
              <input value={crNumber} onChange={(e) => setCrNumber(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>VAT Number</label>
              <input value={vatNumber} onChange={(e) => setVatNumber(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls} style={inputStyle}>
                <option value="SAR">SAR (Saudi Riyal)</option>
                <option value="USD">USD ($)</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Invoice Prefix</label>
              <input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} className={inputCls} style={inputStyle} />
            </div>
          </div>

          <button type="submit" className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
            <Save size={14} /> Save Company Defaults
          </button>
        </form>
      </div>
    </div>
  );
};
