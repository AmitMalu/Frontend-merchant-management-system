import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, Award, CheckCircle2, Clock, DollarSign, FileText, Plus, RefreshCw, Search, ShieldAlert, Undo2, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, NoAccess, PageHeader, Pill, SelectInput, td, th } from '../Employees/ui';
import {
  canHandleChargebacks, chargebackApi, errorMessage, formatDate, money, PRIORITIES, REASONS, STATUSES,
} from './chargebackApi';
import { PriorityPill, StatusPill } from './shared';

const PAGE_SIZE = 10;

const Card = ({ icon, label, value, note, tone, onClick, active }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick}
      className={`${card} p-4 text-left ${onClick ? 'transition hover:border-teal-300' : ''} ${active ? 'ring-2 ring-teal-400' : ''}`}>
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>{React.createElement(icon, { size: 17 })}</span>
      </div>
      <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500">{note}</div>
    </Tag>
  );
};

/** Chargebacks > Cases: the cards, the four tabs, the filters and the list of cases. */
const ChargebacksList = () => {
  const navigate = useNavigate();
  const allowed = canHandleChargebacks();
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('open');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const loadSummary = useCallback(() => {
    chargebackApi.summary().then(setSummary).catch((e) => toast.error(errorMessage(e, 'Could not load the summary')));
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const result = await chargebackApi.list({ tab, q: query, status, priority, reason, page, size: PAGE_SIZE });
      setRows(result.items);
      setTotal(result.total);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the chargeback cases'));
    } finally {
      setLoading(false);
    }
  }, [tab, query, status, priority, reason, page]);

  useEffect(() => { if (allowed) loadRows(); }, [allowed, loadRows]);
  useEffect(() => { if (allowed) loadSummary(); }, [allowed, loadSummary]);

  if (!allowed) return <NoAccess text="You need the Chargeback Management permission to see this page." />;

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!(query || status || priority || reason);
  const refreshAll = () => { loadSummary(); loadRows(); };
  const goTab = (t, nextStatus = '') => { setTab(t); setStatus(nextStatus); setPage(0); };
  const reset = () => { setSearch(''); setQuery(''); setStatus(''); setPriority(''); setReason(''); setPage(0); };

  const tabs = [
    { key: 'open', label: 'Open Cases', count: summary?.openCases },
    { key: 'all', label: 'All Disputes' },
    { key: 'evidence', label: 'Evidence Queue', count: summary?.evidenceQueue },
    { key: 'resolved', label: 'Resolved Cases' },
  ];

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Undo2} title="Chargeback Management" subtitle="Chargebacks raised by the banks: merchant details, proof, follow-ups and the money held.">
        <Btn onClick={refreshAll} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
        <Btn variant="primary" onClick={() => navigate('/dashboard/chargebacks/new')}><Plus size={16} /> Open Case</Btn>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <Card icon={ShieldAlert} label="Open cases" value={summary?.openCases ?? '-'} note="Being worked on" tone="bg-sky-50 text-sky-600"
          onClick={() => goTab('open')} active={tab === 'open' && !status} />
        <Card icon={AlertTriangle} label="Under review" value={summary?.underReview ?? '-'} note="Admin is checking" tone="bg-amber-50 text-amber-600"
          onClick={() => goTab('all', 'UNDER_REVIEW')} active={status === 'UNDER_REVIEW'} />
        <Card icon={FileText} label="Evidence queue" value={summary?.evidenceQueue ?? '-'} note="Waiting for the merchant" tone="bg-violet-50 text-violet-600"
          onClick={() => goTab('evidence')} active={tab === 'evidence'} />
        <Card icon={Clock} label="Due soon" value={summary?.dueSoon ?? '-'} note="Follow-up date is near" tone="bg-rose-50 text-rose-600" />
        <Card icon={Award} label="Won" value={summary?.won ?? '-'} note="Settled in favour" tone="bg-emerald-50 text-emerald-600" />
        <Card icon={XCircle} label="Lost" value={summary?.lost ?? '-'} note="Money debited" tone="bg-slate-100 text-slate-600" />
        <Card icon={DollarSign} label="Disputed volume" value={summary ? money(summary.disputedVolume) : '-'}
          note={summary?.winRatePercent === null || summary?.winRatePercent === undefined ? 'Win rate: -' : `Win rate: ${summary.winRatePercent}%`} tone="bg-blue-50 text-blue-600" />
      </div>

      <div className={card}>
        <div className="flex flex-wrap gap-1 border-b border-slate-100 px-3 pt-2">
          {tabs.map((t) => (
            <button key={t.key} type="button" onClick={() => goTab(t.key)}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition ${tab === t.key ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t.label}{t.count !== undefined ? ` (${t.count})` : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[260px] flex-1">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-teal-400" value={search}
              placeholder="Search case number, transaction, bank reference or RRN…" onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="w-44"><SelectInput placeholder="All statuses" value={status} options={STATUSES}
            onChange={(e) => { setStatus(e.target.value); setPage(0); }} /></div>
          <div className="w-36"><SelectInput placeholder="All priorities" value={priority} options={PRIORITIES}
            onChange={(e) => { setPriority(e.target.value); setPage(0); }} /></div>
          <div className="w-52"><SelectInput placeholder="All reasons" value={reason} options={REASONS}
            onChange={(e) => { setReason(e.target.value); setPage(0); }} /></div>
          <Btn onClick={reset} disabled={!filtered && !status}>Reset</Btn>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Case</th><th className={th}>Merchant</th><th className={th}>Transaction</th>
                <th className={th}>Reason</th><th className={th}>Priority</th><th className={th}>Status</th>
                <th className={th}>Follow-up</th><th className={th}>Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : filtered || status ? 'No case matches these filters.' : tab === 'open' ? 'No open chargeback cases.' : 'No cases here yet.'}
                </td></tr>
              )}
              {rows.map((c) => (
                <tr key={c.id} onClick={() => navigate(`/dashboard/chargebacks/${c.id}`)} className="cursor-pointer hover:bg-slate-50/70">
                  <td className={td}>
                    <div className="font-mono text-xs font-semibold text-sky-700">{c.caseNumber}</div>
                    <div className="text-xs text-slate-400">{money(c.disputedAmount)}</div>
                  </td>
                  <td className={td}><div className="font-medium text-slate-900">{c.merchantName || `Merchant #${c.merchantId}`}</div></td>
                  <td className={td}><div className="font-mono text-xs">{c.transactionRef}</div></td>
                  <td className={`${td} text-xs`}>{c.reasonLabel}</td>
                  <td className={td}><PriorityPill priority={c.priority} /></td>
                  <td className={td}>
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusPill status={c.status} label={c.statusLabel} />
                      {c.needsAdminAttention && <Pill text="New reply" className="bg-rose-50 text-rose-700 ring-rose-200" />}
                    </div>
                  </td>
                  <td className={`${td} text-xs`}>
                    {c.followUpDate ? formatDate(c.followUpDate) : '-'}
                    {c.dueSoon && <div className="font-semibold text-rose-600">Due soon</div>}
                  </td>
                  <td className={`${td} text-xs`}>{formatDate(c.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <CheckCircle2 size={14} className="text-slate-300" />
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

export default ChargebacksList;
