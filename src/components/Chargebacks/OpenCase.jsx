import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Lock, Search, Undo2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, Modal, NoAccess, PageHeader, Pill, SelectInput, td, TextArea, TextInput, th } from '../Employees/ui';
import {
  canHandleChargebacks, chargebackApi, errorMessage, formatDateTime, money, PRIORITIES, REASONS, todayIso,
} from './chargebackApi';
import { FilePicker } from './shared';

/** Chargebacks > Open Case: find the transaction the bank quotes, then enter the bank's details. */
const OpenCase = () => {
  const navigate = useNavigate();
  const allowed = canHandleChargebacks();
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState(null);
  const [picked, setPicked] = useState(null);
  const [form, setForm] = useState({
    disputedAmount: '', reason: '', priority: 'MEDIUM', bankName: '', bankReference: '',
    bankNoticeDate: todayIso(), followUpDate: '', note: '',
  });
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!allowed) return <NoAccess text="You need the Chargeback Management permission to open a case." />;

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const search = async () => {
    const key = q.trim();
    if (key.length < 4) { toast.error('Enter at least 4 characters of the transaction reference, RRN or auth code.'); return; }
    setSearching(true);
    setPicked(null);
    try {
      setResults(await chargebackApi.searchTransactions(key));
    } catch (e) {
      setResults(null);
      toast.error(errorMessage(e, 'Could not search the transactions'));
    } finally {
      setSearching(false);
    }
  };

  const pick = (row) => {
    setPicked(row);
    setErrors({});
    setForm((f) => ({ ...f, disputedAmount: row.amount === null || row.amount === undefined ? '' : String(row.amount) }));
  };

  const validate = () => {
    const e = {};
    const amount = Number(form.disputedAmount);
    if (!form.disputedAmount || !(amount > 0)) e.disputedAmount = 'Enter the disputed amount (more than zero).';
    else if (!/^\d+(\.\d{1,2})?$/.test(String(form.disputedAmount).trim())) e.disputedAmount = 'Use at most 2 decimals.';
    else if (picked?.amount !== null && picked?.amount !== undefined && amount > Number(picked.amount)) e.disputedAmount = `It cannot be more than the transaction amount (${money(picked.amount)}).`;
    if (!form.reason) e.reason = 'Choose the reason.';
    if (form.bankNoticeDate && form.bankNoticeDate > todayIso()) e.bankNoticeDate = 'The notice date cannot be in the future.';
    if (form.followUpDate && form.followUpDate < todayIso()) e.followUpDate = 'The follow-up date cannot be in the past.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const review = () => { if (validate()) setConfirming(true); };

  const submit = async () => {
    setSaving(true);
    try {
      const body = {
        merchantId: picked.merchantId,
        transactionRef: picked.transactionRef,
        disputedAmount: Number(form.disputedAmount),
        reason: form.reason,
        priority: form.priority,
        bankName: form.bankName.trim() || null,
        bankReference: form.bankReference.trim() || null,
        bankNoticeDate: form.bankNoticeDate || null,
        followUpDate: form.followUpDate || null,
        note: form.note.trim() || null,
      };
      const created = await chargebackApi.open(body, files);
      toast.success(`Case ${created.summary.caseNumber} opened. ${money(created.summary.lienAmount)} is held on the merchant wallet.`);
      navigate(`/dashboard/chargebacks/${created.summary.id}`);
    } catch (e) {
      setConfirming(false);
      toast.error(errorMessage(e, 'Could not open the case'));
    } finally {
      setSaving(false);
    }
  };

  const usable = (r) => r.merchantId && !r.openCaseNumber;
  const why = (r) => (r.openCaseNumber ? `Case ${r.openCaseNumber} is already open` : !r.merchantId ? 'Not linked to a merchant' : null);

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Undo2} title="Open a chargeback case" subtitle="Record a chargeback the bank has sent. The disputed amount is held on the merchant wallet.">
        <Btn onClick={() => navigate('/dashboard/chargebacks')}><ArrowLeft size={16} /> Back to cases</Btn>
      </PageHeader>

      <div className={`${card} p-4`}>
        <div className="mb-3 text-sm font-semibold text-slate-800">1. Find the transaction</div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[280px] flex-1">
            <TextInput label="Transaction reference, RRN or auth code" value={q} placeholder="As written in the bank's notice"
              onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()}
              hint="The match is exact, so copy the value from the bank's email." />
          </div>
          <Btn variant="primary" onClick={search} loading={searching}><Search size={16} /> Search</Btn>
        </div>

        {results && (
          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[860px]">
              <thead className="bg-slate-50">
                <tr><th className={th} /><th className={th}>Transaction</th><th className={th}>RRN</th><th className={th}>Date</th>
                  <th className={th}>Amount</th><th className={th}>Card</th><th className={th}>Merchant</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-center text-sm text-slate-400">No transaction matches “{q.trim()}”.</td></tr>}
                {results.map((r, i) => {
                  const ok = usable(r);
                  const on = picked && picked.transactionRef === r.transactionRef && picked.merchantId === r.merchantId;
                  return (
                    <tr key={`${r.transactionRef}-${r.merchantId}-${i}`} className={`${ok ? 'cursor-pointer hover:bg-slate-50' : 'opacity-60'} ${on ? 'bg-teal-50/60' : ''}`}
                      onClick={() => ok && pick(r)}>
                      <td className={td}><input type="radio" aria-label="Select" checked={!!on} disabled={!ok} onChange={() => pick(r)} /></td>
                      <td className={td}><div className="font-mono text-xs">{r.transactionRef}</div><div className="text-[11px] text-slate-400">{r.settled ? 'Settled' : 'Not settled yet'} · {r.status || '-'}</div></td>
                      <td className={`${td} font-mono text-xs`}>{r.rrn || '-'}</td>
                      <td className={`${td} text-xs`}>{formatDateTime(r.date)}</td>
                      <td className={td}>{money(r.amount)}</td>
                      <td className={`${td} text-xs`}>{r.cardBrand || '-'}{r.cardLast4 ? ` ····${r.cardLast4}` : ''}</td>
                      <td className={td}>
                        {r.merchantName || '-'}
                        {why(r) && <div className="mt-0.5"><Pill text={why(r)} className="bg-amber-50 text-amber-700 ring-amber-200" /></div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {picked && (
        <div className={`${card} p-4`}>
          <div className="mb-3 text-sm font-semibold text-slate-800">2. The bank's details</div>
          <div className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <span className="font-semibold">{picked.merchantName}</span> · transaction <span className="font-mono text-xs">{picked.transactionRef}</span> · {money(picked.amount)}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <TextInput label="Disputed amount (₹)" required inputMode="decimal" value={form.disputedAmount} error={errors.disputedAmount}
              onChange={set('disputedAmount')} hint="This amount is held on the merchant wallet." />
            <SelectInput label="Reason" required placeholder="Choose the reason" value={form.reason} options={REASONS} error={errors.reason} onChange={set('reason')} />
            <SelectInput label="Priority" value={form.priority} options={PRIORITIES} onChange={set('priority')} />
            <TextInput label="Bank name" value={form.bankName} maxLength={150} onChange={set('bankName')} />
            <TextInput label="Bank's case number / reference" value={form.bankReference} maxLength={100} onChange={set('bankReference')} hint="As written in the bank's notice." />
            <TextInput label="Bank notice date" type="date" max={todayIso()} value={form.bankNoticeDate} error={errors.bankNoticeDate} onChange={set('bankNoticeDate')} />
            <TextInput label="Follow-up date" type="date" min={todayIso()} value={form.followUpDate} error={errors.followUpDate} onChange={set('followUpDate')}
              hint="The bank gives no fixed time, so choose when to chase. The case shows “Due soon” near this date." />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextArea label="Internal note (the merchant does not see this)" value={form.note} maxLength={2000} onChange={set('note')} />
            <FilePicker label="Bank's notice (kept internal)" value={files} onChange={setFiles} />
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Btn onClick={() => navigate('/dashboard/chargebacks')}>Cancel</Btn>
            <Btn variant="primary" onClick={review}>Review and open case</Btn>
          </div>
        </div>
      )}

      {confirming && (
        <Modal title="Open this case and hold the amount?" size="md" onClose={() => !saving && setConfirming(false)}>
          <div className="flex flex-col gap-3 text-sm text-slate-700">
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-amber-800">
              <Lock size={18} className="mt-0.5 shrink-0" />
              <span><b>{money(form.disputedAmount)}</b> will be held (lien) on <b>{picked.merchantName}</b>'s wallet. The merchant cannot withdraw or spend it until the case is decided. The merchant is told by email.</span>
            </div>
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setConfirming(false)} disabled={saving}>Go back</Btn>
              <Btn variant="primary" onClick={submit} loading={saving}>Open case and hold amount</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default OpenCase;
