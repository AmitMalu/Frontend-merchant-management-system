import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { AlertTriangle, ArrowLeft, FileText, Lock, RefreshCw, Send, Undo2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, PageHeader, Pill, TextArea } from '../Employees/ui';
import { errorMessage, fileSize, formatDate, formatDateTime, money } from './chargebackApi';
import { myChargebackApi } from './myChargebackApi';
import { AttachmentLinks, FilePicker, Info, StatusPill } from './shared';

// What the merchant reads on a timeline entry (the admin screens use their own, more technical, wording).
const EVENT = {
  CASE_RAISED: { label: 'Chargeback raised by the bank', tone: 'bg-sky-500' },
  LIEN_MARKED: { label: 'Amount held on your wallet', tone: 'bg-amber-500' },
  DETAILS_REQUESTED: { label: 'We asked you for details', tone: 'bg-violet-500' },
  MERCHANT_REPLIED: { label: 'You replied', tone: 'bg-sky-500' },
  NOTE: { label: 'Update from our team', tone: 'bg-slate-400' },
  SENT_TO_BANK: { label: 'Details sent to the bank', tone: 'bg-amber-500' },
  BANK_REPLIED: { label: 'Update from the bank', tone: 'bg-amber-500' },
  WON: { label: 'Settled in your favour', tone: 'bg-emerald-500' },
  LOST: { label: 'The bank rejected the dispute', tone: 'bg-rose-500' },
  LIEN_RELEASED: { label: 'Hold released', tone: 'bg-emerald-500' },
  WALLET_DEBITED: { label: 'Amount debited from your wallet', tone: 'bg-rose-500' },
  CANCELLED: { label: 'Case cancelled', tone: 'bg-rose-500' },
  CLOSED: { label: 'Case closed', tone: 'bg-slate-500' },
};
const WHO = { ADMIN: 'Our team', MERCHANT: 'You', SYSTEM: 'System' };

/** What the status means for the merchant, and what (if anything) they need to do. */
const explain = (s) => {
  if (s.resolution === 'CANCELLED') return { tone: 'slate', text: 'This case was cancelled. The held amount was released.' };
  return {
    UNDER_REVIEW: { tone: 'sky', text: 'We are reviewing this chargeback. You can add details or proof at any time.' },
    EVIDENCE_REQUIRED: { tone: 'amber', text: 'We need details from you. Read our request below, then reply with your details and proof.' },
    RESPONDED: { tone: 'sky', text: 'We have sent the details to the bank and are waiting for its answer. You can still add details below.' },
    WON: { tone: 'emerald', text: 'The bank settled this case in your favour. The held amount was released and you can use it again.' },
    LOST: { tone: 'rose', text: 'The bank rejected the dispute. The disputed amount was debited from your wallet.' },
    CLOSED: { tone: 'slate', text: 'This case is closed.' },
  }[s.status] || { tone: 'slate', text: '' };
};
const TONE = {
  sky: 'border-sky-200 bg-sky-50 text-sky-900', amber: 'border-amber-200 bg-amber-50 text-amber-900',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900', rose: 'border-rose-200 bg-rose-50 text-rose-900',
  slate: 'border-slate-200 bg-slate-50 text-slate-700',
};

/** Merchant portal > Chargebacks > one case: what happened, what we need from you, and a place to reply. */
const MyChargebackDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState('');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const marked = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDetail(await myChargebackApi.get(id));
      setFailed('');
      if (!marked.current) {            // opening the case marks the update as read (once)
        marked.current = true;
        myChargebackApi.seen(id).catch(() => {});
      }
    } catch (e) {
      setFailed(errorMessage(e, 'Could not load the case'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (failed) {
    return (
      <div className="flex flex-col gap-3 p-2">
        <Btn onClick={() => navigate('/dashboard/chargebacks')} className="self-start"><ArrowLeft size={16} /> Back to cases</Btn>
        <div className={`${card} p-8 text-center text-sm text-rose-600`}>{failed}</div>
      </div>
    );
  }
  if (!detail) return <div className={`${card} m-2 p-8 text-center text-sm text-slate-400`}>{loading ? 'Loading…' : ''}</div>;

  const s = detail.summary;
  const info = explain(s);
  const request = s.status === 'EVIDENCE_REQUIRED'
    ? [...detail.events].reverse().find((e) => e.type === 'DETAILS_REQUESTED')
    : null;
  const canSend = (message.trim() || files.length > 0) && !sending;

  const send = async () => {
    setSending(true);
    try {
      setDetail(await myChargebackApi.reply(s.id, message.trim(), files));
      setMessage('');
      setFiles([]);
      toast.success('Your reply was sent to our team.');
    } catch (e) {
      toast.error(errorMessage(e, 'Could not send your reply'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Undo2} title={`Case ${s.caseNumber}`} subtitle={`Transaction ${s.transactionRef} · ${s.reasonLabel}`}>
        <Btn onClick={() => navigate('/dashboard/chargebacks')}><ArrowLeft size={16} /> Cases</Btn>
        <Btn onClick={load} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
      </PageHeader>

      <div className={`flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm ${TONE[info.tone]}`}>
        <StatusPill status={s.status} label={s.statusLabel} />
        <span>{info.text}</span>
      </div>

      {request && (
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-violet-900"><AlertTriangle size={16} /> What we need from you</div>
          <div className="whitespace-pre-wrap text-sm text-violet-900">{request.message}</div>
          <AttachmentLinks caseId={s.id} items={request.attachments} download={myChargebackApi.download} />
          <div className="mt-1 text-xs text-violet-700">Asked on {formatDateTime(request.createdAt)}</div>
        </div>
      )}

      {detail.canReply && (
        <div className={`${card} p-5`}>
          <div className="mb-3 text-sm font-semibold text-slate-800">Reply to our team</div>
          <TextArea label="Your details" rows={4} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)}
            hint="For example: what was sold, when and how the customer received it, and any proof you have." />
          <div className="mt-3"><FilePicker label="Attach proof (invoice, delivery slip, photo…)" value={files} onChange={setFiles} /></div>
          <div className="mt-4 flex justify-end">
            <Btn variant="primary" loading={sending} disabled={!canSend} onClick={send}><Send size={16} /> Send reply</Btn>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className={`${card} p-5 xl:col-span-2`}>
          <div className="mb-4 text-sm font-semibold text-slate-800">What has happened</div>
          <ol className="relative flex flex-col gap-5 border-l border-slate-200 pl-5">
            {detail.events.map((e) => {
              const meta = EVENT[e.type] || { label: e.type, tone: 'bg-slate-400' };
              return (
                <li key={e.id} className="relative">
                  <span className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full ring-4 ring-white ${meta.tone}`} />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold text-slate-900">{meta.label}</span>
                    <Pill text={WHO[e.actorType] || e.actorType} className="bg-slate-50 text-slate-600 ring-slate-200" />
                  </div>
                  <div className="text-xs text-slate-400">{formatDateTime(e.createdAt)}</div>
                  {e.message && <div className="mt-1.5 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{e.message}</div>}
                  <AttachmentLinks caseId={s.id} items={e.attachments} download={myChargebackApi.download} />
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex flex-col gap-4">
          <div className={`${card} p-5`}>
            <div className="mb-3 text-sm font-semibold text-slate-800">Case details</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Info label="Disputed amount">{money(s.disputedAmount)}</Info>
              <Info label="Transaction amount">{money(detail.transactionAmount)}</Info>
              <Info label="Reason">{s.reasonLabel}</Info>
              <Info label="Bank notice date">{formatDate(s.bankNoticeDate)}</Info>
              <Info label="Transaction" mono>{s.transactionRef}</Info>
              <Info label="RRN" mono>{detail.rrn}</Info>
              <Info label="Card">{detail.cardBrand}{detail.cardLast4 ? ` ····${detail.cardLast4}` : ''}</Info>
              <Info label="Transaction date">{formatDateTime(detail.transactionDate)}</Info>
            </div>
            {s.lienAmount > 0 && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <Lock size={14} className="shrink-0" /> {money(s.lienAmount)} is held on your wallet for this case.
              </div>
            )}
          </div>

          <div className={`${card} p-5`}>
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><FileText size={16} /> Files ({detail.attachments.length})</div>
            {detail.attachments.length === 0 && <div className="text-xs text-slate-400">No files on this case yet.</div>}
            <ul className="flex flex-col gap-2">
              {detail.attachments.map((a) => (
                <li key={a.id} className="text-xs text-slate-500">
                  <AttachmentLinks caseId={s.id} items={[a]} download={myChargebackApi.download} />
                  <div className="mt-0.5">{a.uploadedByType === 'MERCHANT' ? 'You' : 'Our team'} · {fileSize(a.sizeBytes)} · {formatDate(a.createdAt)}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyChargebackDetail;
