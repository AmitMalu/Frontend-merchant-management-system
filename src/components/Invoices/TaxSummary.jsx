import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Download, Percent, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';
import { Btn, card, NoAccess, PageHeader, Pill, td, th } from '../Employees/ui';
import {
  canHandleInvoices, errorMessage, formatDate, formatPeriod, invoiceApi, money, monthValue, placeOfSupply, TYPE_LABEL,
} from './invoiceApi';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** [from, to] of a filing period, counted from today. */
const rangeOf = (key) => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (key === 'last') return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))];
  if (key === 'quarter') return [iso(new Date(y, m - (m % 3), 1)), iso(new Date(y, m - (m % 3) + 3, 0))];
  if (key === 'year') {
    const start = m >= 3 ? y : y - 1;
    return [`${start}-04-01`, `${start + 1}-03-31`];
  }
  return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
};

const PERIODS = [
  { key: 'month', label: 'This month' },
  { key: 'last', label: 'Last month' },
  { key: 'quarter', label: 'This quarter' },
  { key: 'year', label: 'This financial year' },
  { key: 'custom', label: 'Custom dates' },
];
const DOC_LABEL = { INVOICE: 'Invoice', CREDIT: 'Credit note', DEBIT: 'Debit note' };
const input = 'rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400';

const Stat = ({ label, value, hint, tone = 'text-slate-900' }) => (
  <div className={`${card} p-4`}>
    <div className="text-xs font-medium text-slate-500">{label}</div>
    <div className={`mt-1 font-mono text-lg font-bold ${tone}`}>{value}</div>
    <div className="mt-1 text-xs text-slate-400">{hint}</div>
  </div>
);

const exportExcel = (s) => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([
    ['GST summary', `${s.from} to ${s.to}`],
    [],
    ['Taxable revenue (net)', Number(s.taxableRevenue)],
    ['GST on invoices and debit notes', Number(s.grossGst)],
    ['GST reversed by credit notes', Number(s.creditReversals)],
    ['Net GST liability', Number(s.netGst)],
    ['CGST (net)', Number(s.cgst)],
    ['SGST (net)', Number(s.sgst)],
    ['IGST (net)', Number(s.igst)],
  ]), 'Summary');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([
    ['Date', 'Document', 'Number', 'Against invoice', 'Customer', 'GSTIN', 'Place of supply', 'SAC', 'GST %',
      'Taxable', 'CGST', 'SGST', 'IGST', 'Total'],
    ...s.documents.map((d) => [d.date, DOC_LABEL[d.type], d.number, d.invoiceNumber, d.customerName, d.gstin || '',
      placeOfSupply(d.placeOfSupply), d.sac, Number(d.gstRate),
      // credit notes reduce the totals, so they are written as minus amounts
      ...[d.taxable, d.cgst, d.sgst, d.igst, d.total].map((v) => (d.type === 'CREDIT' ? -Number(v) : Number(v)))]),
  ]), 'Documents');
  XLSX.writeFile(book, `gst-summary-${s.from}-to-${s.to}.xlsx`);
};

/** Invoices & Tax > GST & Tax Summary. */
const TaxSummary = () => {
  const navigate = useNavigate();
  const allowed = canHandleInvoices();
  const [period, setPeriod] = useState('month');
  const [[from, to], setRange] = useState(() => rangeOf('month'));
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = useState(() => monthValue(-1));
  const [pending, setPending] = useState(null);

  const load = useCallback(async () => {
    if (!from || !to) return;
    setLoading(true);
    try {
      setSummary(await invoiceApi.taxSummary(from, to));
    } catch (e) {
      setSummary(null);
      toast.error(errorMessage(e, 'Could not load the GST summary'));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  const loadPending = useCallback(async () => {
    if (!month) return;
    try {
      setPending(await invoiceApi.uninvoiced(month));
    } catch (e) {
      setPending(null);
      toast.error(errorMessage(e, 'Could not check for uninvoiced charges'));
    }
  }, [month]);

  useEffect(() => { if (allowed) load(); }, [allowed, load]);
  useEffect(() => { if (allowed) loadPending(); }, [allowed, loadPending]);

  if (!allowed) return <NoAccess text="You need the Invoice Management permission to see this page." />;

  const choose = (key) => {
    setPeriod(key);
    if (key !== 'custom') setRange(rangeOf(key));
  };
  const documents = summary?.documents || [];

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Percent} title="GST & Tax Summary" subtitle="GST from issued invoices and credit / debit notes, by their date.">
        <Btn onClick={() => { load(); loadPending(); }} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
        <Btn variant="primary" onClick={() => exportExcel(summary)} disabled={!documents.length}><Download size={16} /> Export</Btn>
      </PageHeader>

      <div className={`${card} flex flex-wrap items-center gap-3 p-4`}>
        <select className={input} value={period} onChange={(e) => choose(e.target.value)} aria-label="Filing period">
          {PERIODS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
        {period === 'custom' && (
          <>
            <input type="date" className={input} value={from} aria-label="From" onChange={(e) => setRange([e.target.value, to])} />
            <input type="date" className={input} value={to} aria-label="To" onChange={(e) => setRange([from, e.target.value])} />
          </>
        )}
        <span className="text-xs text-slate-500">{formatDate(from)} to {formatDate(to)}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Taxable platform revenue" value={money(summary?.taxableRevenue)} hint="After credit and debit notes" />
        <Stat label="Gross GST collected" value={money(summary?.grossGst)} hint="Invoices and debit notes" />
        <Stat label="GST credit reversals" value={money(summary?.creditReversals)} hint="Credit notes" tone="text-amber-700" />
        <Stat label="Net GST liability" value={money(summary?.netGst)} tone="text-teal-700"
          hint={summary ? `CGST ${money(summary.cgst)} · SGST ${money(summary.sgst)} · IGST ${money(summary.igst)}` : ''} />
      </div>

      <div className={card}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Date</th><th className={th}>Document</th><th className={th}>Customer</th>
                <th className={th}>Taxable</th><th className={th}>CGST</th><th className={th}>SGST</th>
                <th className={th}>IGST</th><th className={th}>Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {documents.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : 'No invoice or note is dated in this period.'}
                </td></tr>
              )}
              {documents.map((d) => {
                const sign = d.type === 'CREDIT' ? '- ' : '';
                return (
                  <tr key={d.number}>
                    <td className={td}>{formatDate(d.date)}</td>
                    <td className={td}>
                      <div className="font-mono text-xs font-semibold text-sky-700">{d.number}</div>
                      <div className="text-xs text-slate-400">{DOC_LABEL[d.type]}</div>
                    </td>
                    <td className={td}>
                      <div className="font-medium text-slate-900">{d.customerName}</div>
                      <div className="font-mono text-xs text-slate-400">{d.gstin || 'No GSTIN'}</div>
                    </td>
                    <td className={td}>{sign}{money(d.taxable)}</td>
                    <td className={td}>{sign}{money(d.cgst)}</td>
                    <td className={td}>{sign}{money(d.sgst)}</td>
                    <td className={td}>{sign}{money(d.igst)}</td>
                    <td className={`${td} font-semibold`}>{sign}{money(d.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div>
            <div className="font-semibold text-slate-900">Charged but not invoiced</div>
            <div className="text-xs text-slate-500">These charges are not in the totals above. GST is due on them too.</div>
          </div>
          <input type="month" className={input} value={month} max={monthValue(0)} aria-label="Month of the charges"
            onChange={(e) => setMonth(e.target.value)} />
        </div>
        {!pending || pending.customers.length === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-slate-400">
            {pending ? `Everyone charged in ${formatPeriod(pending.period)} has an issued invoice.` : 'Not checked.'}
          </div>
        ) : (
          <div className="p-4">
            <div className="mb-3 text-sm text-amber-700">
              {pending.customers.length} customer(s), {money(pending.total)} including GST, in {formatPeriod(pending.period)}.
            </div>
            <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {pending.customers.map((c) => (
                <li key={`${c.customerType}-${c.customerId}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span className="font-medium text-slate-900">{c.name}</span>{' '}
                    <span className="text-xs text-slate-400">{TYPE_LABEL[c.customerType]}</span>{' '}
                    {c.draft && <Pill text="Draft" className="bg-amber-50 text-amber-700 ring-amber-200" />}
                  </span>
                  <span className="font-mono">{money(c.amount)}</span>
                </li>
              ))}
            </ul>
            <Btn className="mt-3" onClick={() => navigate('/dashboard/invoices')}>Go to Invoices</Btn>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaxSummary;
