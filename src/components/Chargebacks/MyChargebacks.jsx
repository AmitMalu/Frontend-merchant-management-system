import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, Bell, FileText, Lock, RefreshCw, ShieldAlert, Undo2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, PageHeader, Pill, td, th } from '../Employees/ui';
import { errorMessage, formatDate, money } from './chargebackApi';
import { myChargebackApi } from './myChargebackApi';
import { StatusPill } from './shared';

const PAGE_SIZE = 10;

const Stat = ({ icon, label, value, note, tone }) => (
  <div className={`${card} p-4`}>
    <div className="flex items-start justify-between">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>{React.createElement(icon, { size: 17 })}</span>
    </div>
    <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
    <div className="text-xs text-slate-500">{note}</div>
  </div>
);

/** Merchant portal > Chargebacks: the cases the bank has raised on this merchant's card transactions. */
const MyChargebacks = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [tab, setTab] = useState('open');
  const [loading, setLoading] = useState(false);

  const loadSummary = useCallback(() => {
    myChargebackApi.summary().then(setSummary).catch((e) => toast.error(errorMessage(e, 'Could not load your chargeback summary')));
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const result = await myChargebackApi.list({ tab, page, size: PAGE_SIZE });
      setRows(result.items);
      setTotal(result.total);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load your chargeback cases'));
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  useEffect(() => { loadRows(); }, [loadRows]);
  useEffect(() => { loadSummary(); }, [loadSummary]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const refreshAll = () => { loadSummary(); loadRows(); };
  const tabs = [
    { key: 'open', label: 'Open cases', count: summary?.openCases },
    { key: 'all', label: 'All cases' },
    { key: 'resolved', label: 'Resolved cases' },
  ];

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Undo2} title="Chargebacks" subtitle="Cases the bank has raised on your card transactions. Reply with your details and proof when we ask.">
        <Btn onClick={refreshAll} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
      </PageHeader>

      {summary?.needsYourReply > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span><b>{summary.needsYourReply}</b> {summary.needsYourReply === 1 ? 'case is' : 'cases are'} waiting for your reply. Please open {summary.needsYourReply === 1 ? 'it' : 'them'}, read what we need and send your details and proof.</span>
        </div>
      )}
      {summary?.amountHeld > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
          <Lock size={18} className="mt-0.5 shrink-0 text-slate-500" />
          <span><b>{money(summary.amountHeld)}</b> of your wallet is held for open chargeback cases. You cannot withdraw or spend it until the cases are decided. It is released if the bank settles in your favour, and debited if the bank rejects the dispute.</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={ShieldAlert} label="Open cases" value={summary?.openCases ?? '-'} note="Not decided yet" tone="bg-sky-50 text-sky-600" />
        <Stat icon={FileText} label="Waiting for your reply" value={summary?.needsYourReply ?? '-'} note="We need details from you" tone="bg-violet-50 text-violet-600" />
        <Stat icon={Bell} label="New updates" value={summary?.unseenUpdates ?? '-'} note="Cases with news you have not read" tone="bg-rose-50 text-rose-600" />
        <Stat icon={Lock} label="Amount held" value={summary ? money(summary.amountHeld) : '-'} note="Held on your wallet" tone="bg-amber-50 text-amber-600" />
      </div>

      <div className={card}>
        <div className="flex flex-wrap gap-1 border-b border-slate-100 px-3 pt-2">
          {tabs.map((t) => (
            <button key={t.key} type="button" onClick={() => { setTab(t.key); setPage(0); }}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition ${tab === t.key ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t.label}{t.count !== undefined ? ` (${t.count})` : ''}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Case</th><th className={th}>Transaction</th><th className={th}>Reason</th>
                <th className={th}>Status</th><th className={th}>Notice date</th><th className={th}>Last update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : tab === 'open' ? 'You have no open chargeback cases.' : 'No cases here.'}
                </td></tr>
              )}
              {rows.map((c) => (
                <tr key={c.id} onClick={() => navigate(`/dashboard/chargebacks/${c.id}`)} className="cursor-pointer hover:bg-slate-50/70">
                  <td className={td}>
                    <div className="font-mono text-xs font-semibold text-sky-700">{c.caseNumber}</div>
                    <div className="text-xs text-slate-500">{money(c.disputedAmount)}</div>
                  </td>
                  <td className={td}><div className="font-mono text-xs">{c.transactionRef}</div></td>
                  <td className={`${td} text-xs`}>{c.reasonLabel}</td>
                  <td className={td}>
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusPill status={c.status} label={c.statusLabel} />
                      {c.status === 'EVIDENCE_REQUIRED' && <Pill text="Your reply is needed" className="bg-amber-50 text-amber-800 ring-amber-200" />}
                    </div>
                  </td>
                  <td className={`${td} text-xs`}>{formatDate(c.bankNoticeDate)}</td>
                  <td className={`${td} text-xs`}>{formatDate(c.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <div className="text-xs text-slate-500">
            {total === 0 ? 'No records' : `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} of ${total} cases`}
          </div>
          <div className="flex items-center gap-2">
            <Btn onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Previous</Btn>
            <span className="text-xs text-slate-500">Page {page + 1} of {pages}</span>
            <Btn onClick={() => setPage((p) => p + 1)} disabled={page + 1 >= pages}>Next</Btn>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyChargebacks;
