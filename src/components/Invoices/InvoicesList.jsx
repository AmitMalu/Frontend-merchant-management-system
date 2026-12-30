import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { FileText, IndianRupee, Percent, PencilLine, Plus, RefreshCw, Search, Settings } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, NoAccess, PageHeader, Pill, SelectInput, td, th } from '../Employees/ui';
import { canHandleInvoices, errorMessage, formatPeriod, invoiceApi, money, TYPE_LABEL } from './invoiceApi';
import GenerateInvoiceModal from './GenerateInvoiceModal';

const PAGE_SIZE = 10;

const Card = ({ icon, label, value, tone }) => (
  <div className={`${card} p-4`}>
    <div className="flex items-start justify-between">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>{React.createElement(icon, { size: 17 })}</span>
    </div>
    <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
  </div>
);

export const StatusPill = ({ status }) => (status === 'ISSUED'
  ? <Pill text="Issued" className="bg-emerald-50 text-emerald-700 ring-emerald-200" />
  : <Pill text="Draft" className="bg-amber-50 text-amber-700 ring-amber-200" />);

/** Invoices & Tax > Invoices: the totals, the filters and the list. */
const InvoicesList = () => {
  const navigate = useNavigate();
  const allowed = canHandleInvoices();
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [customerType, setCustomerType] = useState('');
  const [period, setPeriod] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const loadSummary = useCallback(() => {
    invoiceApi.summary().then(setSummary).catch((e) => toast.error(errorMessage(e, 'Could not load the totals')));
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const result = await invoiceApi.list({ status, customerType, period, q: query, page, size: PAGE_SIZE });
      setRows(result.items);
      setTotal(result.total);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the invoices'));
    } finally {
      setLoading(false);
    }
  }, [status, customerType, period, query, page]);

  useEffect(() => { if (allowed) loadRows(); }, [allowed, loadRows]);
  useEffect(() => { if (allowed) loadSummary(); }, [allowed, loadSummary]);

  if (!allowed) return <NoAccess text="You need the Invoice Management permission to see this page." />;

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!(status || customerType || period || query);
  const reset = () => { setStatus(''); setCustomerType(''); setPeriod(''); setSearch(''); setQuery(''); setPage(0); };
  const tabs = [
    { key: '', label: 'All Invoices' },
    { key: 'ISSUED', label: 'Issued' },
    { key: 'DRAFT', label: 'Drafts' },
  ];

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={FileText} title="Invoice Management" subtitle="GST invoices for the charges taken from merchants and franchises, one per month.">
        <Btn onClick={() => { loadSummary(); loadRows(); }} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
        <Btn onClick={() => navigate('/dashboard/invoices/settings')}><Settings size={16} /> Settings</Btn>
        <Btn variant="primary" onClick={() => setGenerating(true)}><Plus size={16} /> Generate Invoice</Btn>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card icon={IndianRupee} label="Total invoiced" value={summary ? money(summary.issuedTotal) : '-'} tone="bg-sky-50 text-sky-600" />
        <Card icon={Percent} label="GST in invoices" value={summary ? money(summary.issuedGst) : '-'} tone="bg-violet-50 text-violet-600" />
        <Card icon={FileText} label="Issued invoices" value={summary?.issuedCount ?? '-'} tone="bg-emerald-50 text-emerald-600" />
        <Card icon={PencilLine} label="Drafts" value={summary?.draftCount ?? '-'} tone="bg-amber-50 text-amber-600" />
      </div>

      <div className={card}>
        <div className="flex flex-wrap gap-1 border-b border-slate-100 px-3 pt-2">
          {tabs.map((t) => (
            <button key={t.label} type="button" onClick={() => { setStatus(t.key); setPage(0); }}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition ${status === t.key ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[240px] flex-1">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-teal-400" value={search}
              placeholder="Search name or invoice number…" onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="w-60"><SelectInput placeholder="All customer types" value={customerType}
            options={[{ value: 'MERCHANT', label: 'Merchants' }, { value: 'FRANCHISE', label: 'Franchises' }]}
            onChange={(e) => { setCustomerType(e.target.value); setPage(0); }} /></div>
          <input type="month" aria-label="Billing month" value={period} onChange={(e) => { setPeriod(e.target.value); setPage(0); }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
          <Btn onClick={reset} disabled={!filtered}>Reset</Btn>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Invoice / Period</th><th className={th}>Customer</th><th className={th}>Taxable value</th>
                <th className={th}>GST</th><th className={th}>Total</th><th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : filtered ? 'No invoice matches these filters.' : 'No invoices yet. Use Generate Invoice.'}
                </td></tr>
              )}
              {rows.map((i) => (
                <tr key={i.id} onClick={() => navigate(`/dashboard/invoices/${i.id}`)} className="cursor-pointer hover:bg-slate-50/70">
                  <td className={td}>
                    <div className="font-mono text-xs font-semibold text-sky-700">{i.invoiceNumber || 'Draft'}</div>
                    <div className="text-xs text-slate-400">{formatPeriod(i.period)}</div>
                  </td>
                  <td className={td}>
                    <div className="font-medium text-slate-900">{i.customerName}</div>
                    <div className="text-xs text-slate-400">{TYPE_LABEL[i.customerType]}</div>
                  </td>
                  <td className={td}>{money(i.taxable)}</td>
                  <td className={td}>{money(i.gst)}</td>
                  <td className={`${td} font-semibold`}>{money(i.total)}</td>
                  <td className={td}><StatusPill status={i.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <div className="text-xs text-slate-500">
            {total === 0 ? 'No records' : `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} of ${total} invoices`}
          </div>
          <div className="flex items-center gap-2">
            <Btn onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Previous</Btn>
            <span className="text-xs text-slate-500">Page {page + 1} of {pages}</span>
            <Btn onClick={() => setPage((p) => p + 1)} disabled={page + 1 >= pages}>Next</Btn>
          </div>
        </div>
      </div>

      {generating && (
        <GenerateInvoiceModal onClose={() => setGenerating(false)}
          onOpen={(id) => navigate(`/dashboard/invoices/${id}`)} />
      )}
    </div>
  );
};

export default InvoicesList;
