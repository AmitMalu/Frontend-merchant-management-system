import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { FilePlus, Plus, RefreshCw, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, NoAccess, PageHeader, Pill, td, th } from '../Employees/ui';
import { canHandleInvoices, errorMessage, formatDate, invoiceApi, money, NOTE_LABEL } from './invoiceApi';
import NoteModal from './NoteModal';

const PAGE_SIZE = 10;

/** Invoices & Tax > Credit / Debit Notes: every note made, and making a new one. */
const NotesList = () => {
  const navigate = useNavigate();
  const allowed = canHandleInvoices();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await invoiceApi.notes({ type, q: query, page, size: PAGE_SIZE });
      setRows(result.items);
      setTotal(result.total);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the notes'));
    } finally {
      setLoading(false);
    }
  }, [type, query, page]);

  useEffect(() => { if (allowed) load(); }, [allowed, load]);

  if (!allowed) return <NoAccess text="You need the Invoice Management permission to see this page." />;

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const tabs = [{ key: '', label: 'All Notes' }, { key: 'CREDIT', label: 'Credit' }, { key: 'DEBIT', label: 'Debit' }];

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={FilePlus} title="Credit / Debit Notes" subtitle="Corrections to issued invoices.">
        <Btn onClick={load} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
        <Btn variant="primary" onClick={() => setAdding(true)}><Plus size={16} /> New Note</Btn>
      </PageHeader>

      <div className={card}>
        <div className="flex flex-wrap gap-1 border-b border-slate-100 px-3 pt-2">
          {tabs.map((t) => (
            <button key={t.label} type="button" onClick={() => { setType(t.key); setPage(0); }}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition ${type === t.key ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="border-b border-slate-100 p-4">
          <div className="relative max-w-md">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-teal-400" value={search}
              placeholder="Search name, note or invoice number…" onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Note</th><th className={th}>Type</th><th className={th}>Invoice / Customer</th>
                <th className={th}>Reason</th><th className={th}>Amount</th><th className={th}>Wallet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : type || query ? 'No note matches these filters.' : 'No credit or debit notes yet.'}
                </td></tr>
              )}
              {rows.map((n) => (
                <tr key={n.id} onClick={() => navigate(`/dashboard/invoices/${n.invoiceId}`)} className="cursor-pointer hover:bg-slate-50/70">
                  <td className={td}>
                    <div className="font-mono text-xs font-semibold text-sky-700">{n.noteNumber}</div>
                    <div className="text-xs text-slate-400">{formatDate(n.noteDate)}</div>
                  </td>
                  <td className={td}>
                    <Pill text={NOTE_LABEL[n.type]} className={n.type === 'CREDIT' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'} />
                  </td>
                  <td className={td}>
                    <div className="font-medium text-slate-900">{n.customerName}</div>
                    <div className="font-mono text-xs text-slate-400">{n.invoiceNumber}</div>
                  </td>
                  <td className={`${td} max-w-xs`}>{n.reason}</td>
                  <td className={`${td} font-semibold`}>{money(n.total)}</td>
                  <td className={td}>{n.walletReturned ? 'Returned' : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <div className="text-xs text-slate-500">
            {total === 0 ? 'No records' : `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} of ${total} notes`}
          </div>
          <div className="flex items-center gap-2">
            <Btn onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Previous</Btn>
            <span className="text-xs text-slate-500">Page {page + 1} of {pages}</span>
            <Btn onClick={() => setPage((p) => p + 1)} disabled={page + 1 >= pages}>Next</Btn>
          </div>
        </div>
      </div>

      {adding && <NoteModal onClose={() => setAdding(false)} onCreated={() => { setAdding(false); load(); }} />}
    </div>
  );
};

export default NotesList;
