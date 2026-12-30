import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Percent, RefreshCw, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';
import { Btn, card, Field, Modal, NoAccess, PageHeader, Pill, td, TextInput, th } from '../Employees/ui';
import { canHandleInvoices, errorMessage, formatDate, formatPeriod, invoiceApi, money } from './invoiceApi';

const STATUS = {
  PENDING: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  DEDUCTED: { label: 'Deducted', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
  CERTIFICATE: { label: 'Certificate available', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  BELOW_LIMIT: { label: 'Below limit', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  INCLUDED_LATER: { label: 'Included in a later month', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
};
const input = 'rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400';

/** The calendar year the running financial year (April to March) started in. */
const currentYear = () => {
  const now = new Date();
  return now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const sum = (rows, pick) => rows.reduce((total, r) => total + Number(pick(r) || 0), 0);

const Stat = ({ label, value, hint, tone = 'text-slate-900' }) => (
  <div className={`${card} p-4`}>
    <div className="text-xs font-medium text-slate-500">{label}</div>
    <div className={`mt-1 font-mono text-lg font-bold ${tone}`}>{value}</div>
    <div className="mt-1 text-xs text-slate-400">{hint}</div>
  </div>
);

const exportExcel = (register, rows) => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([
    ['Month', 'Franchise', 'PAN', 'Commission', 'Year so far', 'Rate %', 'TDS due', 'Status', 'TDS recorded',
      'Deducted on', 'Reference', 'Certificate'],
    ...rows.map((r) => [r.period, r.franchiseName, r.pan || '', Number(r.commission), Number(r.cumulative),
      Number(r.rate), Number(r.tdsDue), STATUS[r.status].label,
      r.recordedTds === null ? '' : Number(r.recordedTds), r.deductedOn || '', r.reference || '', r.certificateNumber || '']),
  ]), 'TDS');
  XLSX.writeFile(book, `tds-${register.financialYear}.xlsx`);
};

/** Invoices & Tax > TDS Management: TDS on franchise commission. A register only; no wallet is touched. */
const TdsManagement = () => {
  const allowed = canHandleInvoices();
  const [year, setYear] = useState(currentYear);
  const [register, setRegister] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [action, setAction] = useState(null); // { kind: 'deduct' | 'certificate' | 'undo', row }
  const [form, setForm] = useState({ deductedOn: '', reference: '', number: '', file: null });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRegister(await invoiceApi.tds(year));
    } catch (e) {
      setRegister(null);
      toast.error(errorMessage(e, 'Could not load the TDS register'));
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { if (allowed) load(); }, [allowed, load]);

  const all = useMemo(() => register?.rows || [], [register]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((r) => (!status || r.status === status)
      && (!q || [r.franchiseName, r.pan, r.reference, r.certificateNumber].some((v) => (v || '').toLowerCase().includes(q))));
  }, [all, search, status]);

  if (!allowed) return <NoAccess text="You need the Invoice Management permission to see this page." />;

  const open = (kind, row) => {
    setForm({ deductedOn: today(), reference: '', number: row.certificateNumber || '', file: null });
    setAction({ kind, row });
  };

  const save = async (e) => {
    e.preventDefault();
    const { kind, row } = action;
    setSaving(true);
    try {
      if (kind === 'deduct') {
        await invoiceApi.markDeducted(row.franchiseId, row.period, { deductedOn: form.deductedOn, reference: form.reference });
      } else if (kind === 'undo') {
        await invoiceApi.undoDeducted(row.franchiseId, row.period);
      } else {
        await invoiceApi.saveCertificate(row.franchiseId, row.period, form.number, form.file);
      }
      toast.success('Saved');
      setAction(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  const download = async (row) => {
    try {
      const url = URL.createObjectURL(await invoiceApi.certificateFile(row.franchiseId, row.period));
      const a = document.createElement('a');
      a.href = url;
      a.download = `tds-certificate-${row.franchiseName}-${row.period}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download the certificate');
    }
  };

  const applicable = all.filter((r) => r.status !== 'BELOW_LIMIT');
  const recorded = all.filter((r) => r.recordedTds !== null);
  const due = all.filter((r) => r.status === 'PENDING');
  const titles = { deduct: 'Mark TDS as deducted', certificate: 'TDS certificate', undo: 'Undo the deducted mark' };

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Percent} title="TDS Management" subtitle="TDS on franchise commission.">
        <Btn onClick={load} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
        <Btn variant="primary" onClick={() => exportExcel(register, rows)} disabled={!rows.length}><Download size={16} /> Export</Btn>
      </PageHeader>

      {register && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
          TDS is due once a franchise's commission in the year is more than {money(register.limit)}, then on the whole amount,
          at {Number(register.rate)}% (20% without a PAN). This page only keeps the record: it does not take money from any wallet.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Commission liable to TDS" value={money(sum(applicable, (r) => r.commission))} hint="Franchises above the limit" />
        <Stat label="TDS deducted" value={money(sum(recorded, (r) => r.recordedTds))} hint={`${recorded.length} entries`} tone="text-teal-700" />
        <Stat label="TDS pending" value={money(sum(due, (r) => r.tdsDue))} hint={`${due.length} entries`} tone="text-amber-700" />
        <Stat label="Certificates" value={all.filter((r) => r.status === 'CERTIFICATE').length} hint="Form 131 (earlier 16A)" />
      </div>

      <div className={card}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <select className={input} value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Financial year">
            {[0, 1, 2].map((back) => {
              const y = currentYear() - back;
              return <option key={y} value={y}>FY {y}-{String((y + 1) % 100).padStart(2, '0')}</option>;
            })}
          </select>
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="TDS status">
            <option value="">All statuses</option>
            {Object.entries(STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
          </select>
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input className={`${input} w-full pl-9`} value={search} placeholder="Search franchise, PAN, reference…"
              onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Franchise</th><th className={th}>Month</th><th className={th}>Commission</th>
                <th className={th}>Year so far</th><th className={th}>TDS</th><th className={th}>Status</th><th className={th}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : all.length ? 'No entry matches these filters.' : 'No franchise commission in this year.'}
                </td></tr>
              )}
              {rows.map((r) => {
                const changed = r.recordedTds !== null && Number(r.recordedTds) !== Number(r.tdsDue);
                return (
                  <tr key={`${r.franchiseId}-${r.period}`}>
                    <td className={td}>
                      <div className="font-medium text-slate-900">{r.franchiseName}</div>
                      <div className={`font-mono text-xs ${r.pan ? 'text-slate-400' : 'text-rose-600'}`}>{r.pan || 'No valid PAN'}</div>
                    </td>
                    <td className={td}>{formatPeriod(r.period)}</td>
                    <td className={td}>{money(r.commission)}</td>
                    <td className={td}>{money(r.cumulative)}</td>
                    <td className={td}>
                      <div className="font-semibold">{money(r.recordedTds ?? r.tdsDue)}</div>
                      <div className="text-xs text-slate-400">at {Number(r.rate)}%</div>
                      {changed && <div className="text-xs text-rose-600">Now works out to {money(r.tdsDue)}</div>}
                    </td>
                    <td className={td}>
                      <Pill text={STATUS[r.status].label} className={STATUS[r.status].className} />
                      {r.deductedOn && <div className="mt-1 text-xs text-slate-400">{formatDate(r.deductedOn)}{r.reference ? ` · ${r.reference}` : ''}</div>}
                      {r.certificateNumber && <div className="text-xs text-slate-400">No. {r.certificateNumber}</div>}
                    </td>
                    <td className={td}>
                      <div className="flex flex-wrap gap-2">
                        {r.status === 'PENDING' && (r.monthClosed
                          ? <Btn onClick={() => open('deduct', r)}>Mark deducted</Btn>
                          : <span className="text-xs text-slate-400">After the month ends</span>)}
                        {(r.status === 'DEDUCTED' || r.status === 'CERTIFICATE') && (
                          <Btn onClick={() => open('certificate', r)}>{r.certificateNumber ? 'Edit certificate' : 'Add certificate'}</Btn>
                        )}
                        {r.status === 'DEDUCTED' && <Btn variant="subtle" onClick={() => open('undo', r)}>Undo</Btn>}
                        {r.hasFile && <Btn variant="subtle" onClick={() => download(r)}><Download size={14} /> PDF</Btn>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {action && (
        <Modal title={titles[action.kind]} size="md" onClose={() => setAction(null)}>
          <form onSubmit={save} className="flex flex-col gap-4">
            <div className="text-sm text-slate-600">
              {action.row.franchiseName}, {formatPeriod(action.row.period)}, TDS {money(action.row.recordedTds ?? action.row.tdsDue)}
            </div>
            {action.kind === 'deduct' && (
              <>
                <TextInput label="Deducted on" type="date" required max={today()} value={form.deductedOn}
                  onChange={(e) => setForm({ ...form, deductedOn: e.target.value })} />
                <TextInput label="Reference" hint="Challan or voucher number, optional" maxLength={100} value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })} />
              </>
            )}
            {action.kind === 'certificate' && (
              <>
                <TextInput label="Certificate number" required maxLength={40} value={form.number}
                  onChange={(e) => setForm({ ...form, number: e.target.value })} />
                <Field label="Certificate PDF" hint="Optional, up to 5 MB">
                  <input type="file" accept="application/pdf" className="text-sm"
                    onChange={(e) => setForm({ ...form, file: e.target.files[0] || null })} />
                </Field>
              </>
            )}
            {action.kind === 'undo' && <p className="text-sm text-slate-600">This entry will go back to Pending.</p>}
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setAction(null)}>Cancel</Btn>
              <Btn type="submit" variant="primary" loading={saving}>{action.kind === 'undo' ? 'Undo' : 'Save'}</Btn>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default TdsManagement;
