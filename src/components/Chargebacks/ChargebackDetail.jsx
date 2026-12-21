import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Ban, Banknote, CheckCircle2, Edit3, FileText, Lock, Mail, MessageSquare, MessageSquarePlus, RefreshCw, Send, Undo2, XCircle } from 'lucide-react';
import { Btn, card, NoAccess, PageHeader, Pill } from '../Employees/ui';
import { canHandleChargebacks, chargebackApi, errorMessage, fileSize, formatDate, formatDateTime, money } from './chargebackApi';
import { AttachmentLinks, Info, PriorityPill, StatusPill } from './shared';
import {
  CancelModal, CloseModal, NoteModal, RequestDetailsModal, ResolveModal, SendToBankModal, UpdateModal,
} from './CaseActionModals';

const EVENT = {
  CASE_RAISED: { label: 'Case raised', tone: 'bg-sky-500' },
  LIEN_MARKED: { label: 'Amount held on the wallet', tone: 'bg-amber-500' },
  DETAILS_REQUESTED: { label: 'Details requested from the merchant', tone: 'bg-violet-500' },
  MERCHANT_REPLIED: { label: 'Merchant replied', tone: 'bg-sky-500' },
  NOTE: { label: 'Note', tone: 'bg-slate-400' },
  EMAIL_TO_BANK: { label: 'Email sent to the bank', tone: 'bg-amber-500' },
  SENT_TO_BANK: { label: 'Sent to the bank', tone: 'bg-amber-500' },
  BANK_REPLIED: { label: 'Bank replied', tone: 'bg-amber-500' },
  CASE_UPDATED: { label: 'Case updated', tone: 'bg-slate-400' },
  WON: { label: 'Settled in the merchant’s favour (won)', tone: 'bg-emerald-500' },
  LOST: { label: 'Rejected by the bank (lost)', tone: 'bg-rose-500' },
  LIEN_RELEASED: { label: 'Hold released', tone: 'bg-emerald-500' },
  WALLET_DEBITED: { label: 'Wallet debited', tone: 'bg-rose-500' },
  CANCELLED: { label: 'Case cancelled', tone: 'bg-rose-500' },
  CLOSED: { label: 'Case closed', tone: 'bg-slate-500' },
};
const ACTOR_LABEL = { ADMIN: 'Admin', MERCHANT: 'Merchant', SYSTEM: 'System' };
const CATEGORY_LABEL = { BANK_NOTICE: 'Bank notice', MERCHANT_PROOF: 'Merchant proof', ADMIN_PROOF: 'Admin file', BANK_REPLY: 'Bank reply' };

/** What happens next, in plain words. */
const nextStep = (status, attention) => {
  if (attention) return 'The merchant replied. Read the new details, then send them to the bank or ask the merchant again.';
  return {
    UNDER_REVIEW: 'Review the case. Ask the merchant for details, or write to the bank.',
    EVIDENCE_REQUIRED: 'Waiting for the merchant to reply.',
    RESPONDED: 'Sent to the bank. Record the bank’s reply, or decide the case when the bank answers.',
    WON: 'Settled in the merchant’s favour and the hold was released. You can close the case.',
    LOST: 'The bank rejected the dispute and the amount was debited. You can close the case.',
    CLOSED: 'This case is closed.',
  }[status];
};

const Timeline = ({ caseId, events }) => (
  <ol className="relative flex flex-col gap-5 border-l border-slate-200 pl-5">
    {events.map((e) => {
      const meta = EVENT[e.type] || { label: e.type, tone: 'bg-slate-400' };
      return (
        <li key={e.id} className="relative">
          <span className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full ring-4 ring-white ${meta.tone}`} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-semibold text-slate-900">{meta.label}</span>
            <Pill text={ACTOR_LABEL[e.actorType] || e.actorType} className="bg-slate-50 text-slate-600 ring-slate-200" />
            {e.visibleToMerchant
              ? <Pill text="Merchant can see this" className="bg-emerald-50 text-emerald-700 ring-emerald-200" />
              : <Pill text="Internal only" className="bg-slate-100 text-slate-500 ring-slate-200" />}
          </div>
          <div className="text-xs text-slate-400">{e.actorName ? `${e.actorName} · ` : ''}{formatDateTime(e.createdAt)}</div>
          {e.fromStatus && e.toStatus && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><StatusPill status={e.fromStatus} /> <span>→</span> <StatusPill status={e.toStatus} /></div>
          )}
          {e.message && <div className="mt-1.5 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{e.message}</div>}
          <AttachmentLinks caseId={caseId} items={e.attachments} />
        </li>
      );
    })}
  </ol>
);

/** Chargebacks > one case: the timeline, the details and wallet, and the actions allowed for its status. */
const ChargebackDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const allowed = canHandleChargebacks();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState('');
  const [modal, setModal] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDetail(await chargebackApi.get(id));
      setFailed('');
    } catch (e) {
      setFailed(errorMessage(e, 'Could not load the case'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { if (allowed) load(); }, [allowed, load]);

  if (!allowed) return <NoAccess text="You need the Chargeback Management permission to see this page." />;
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
  const can = (a) => detail.allowedActions.includes(a);
  const done = (next) => { setDetail(next); setModal(null); };
  const wallet = detail.wallet;
  const open = ['RAISED', 'UNDER_REVIEW', 'EVIDENCE_REQUIRED', 'RESPONDED'].includes(s.status);

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Undo2} title={`Case ${s.caseNumber}`} subtitle={`${s.merchantName || `Merchant #${s.merchantId}`} · transaction ${s.transactionRef}`}>
        <Btn onClick={() => navigate('/dashboard/chargebacks')}><ArrowLeft size={16} /> Cases</Btn>
        <Btn onClick={load} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
      </PageHeader>

      <div className={`${card} flex flex-wrap items-center gap-2 p-3`}>
        <StatusPill status={s.status} label={s.statusLabel} />
        <PriorityPill priority={s.priority} />
        {s.resolution === 'CANCELLED' && <Pill text="Cancelled" className="bg-rose-50 text-rose-700 ring-rose-200" />}
        {s.dueSoon && <Pill text="Due soon" className="bg-rose-50 text-rose-700 ring-rose-200" />}
        <span className="ml-1 text-sm text-slate-600">{nextStep(s.status, s.needsAdminAttention)}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {can('REQUEST_DETAILS') && <Btn variant="primary" onClick={() => setModal('request')}><MessageSquare size={16} /> Ask merchant for details</Btn>}
        {can('SEND_TO_BANK') && <Btn variant="primary" onClick={() => setModal('bank')}><Send size={16} /> Send to bank</Btn>}
        {can('BANK_REPLY') && <Btn onClick={() => setModal('reply')}><Mail size={16} /> Record bank reply</Btn>}
        {can('ADD_NOTE') && <Btn onClick={() => setModal('note')}><MessageSquarePlus size={16} /> Add note / proof</Btn>}
        {can('UPDATE') && <Btn onClick={() => setModal('update')}><Edit3 size={16} /> Edit</Btn>}
        {can('RESOLVE_WON') && <Btn onClick={() => setModal('won')} className="!text-emerald-700 !ring-emerald-300 hover:!bg-emerald-50"><CheckCircle2 size={16} /> Bank settled · release hold</Btn>}
        {can('RESOLVE_LOST') && <Btn onClick={() => setModal('lost')} className="!text-rose-700 !ring-rose-300 hover:!bg-rose-50"><XCircle size={16} /> Bank rejected · debit wallet</Btn>}
        {can('CANCEL') && <Btn variant="subtle" onClick={() => setModal('cancel')}><Ban size={16} /> Cancel case</Btn>}
        {can('CLOSE') && <Btn variant="primary" onClick={() => setModal('close')}>Close case</Btn>}
      </div>
      {open && !can('RESOLVE_WON') && (
        <div className="-mt-2 text-xs text-slate-400">Settling or rejecting a case moves money, so it needs the “Chargeback Resolve” permission (SuperAdmin or an Admin).</div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className={`${card} p-5 xl:col-span-2`}>
          <div className="mb-4 text-sm font-semibold text-slate-800">Timeline</div>
          <Timeline caseId={s.id} events={detail.events} />
        </div>

        <div className="flex flex-col gap-4">
          <div className={`${card} p-5`}>
            <div className="mb-3 text-sm font-semibold text-slate-800">Case details</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Info label="Merchant">{s.merchantName}</Info>
              <Info label="Reason">{s.reasonLabel}</Info>
              <Info label="Disputed amount">{money(s.disputedAmount)}</Info>
              <Info label="Transaction amount">{money(detail.transactionAmount)}</Info>
              <Info label="Transaction" mono>{s.transactionRef}</Info>
              <Info label="RRN" mono>{detail.rrn}</Info>
              <Info label="Auth code" mono>{detail.authCode}</Info>
              <Info label="Card">{detail.cardBrand}{detail.cardLast4 ? ` ····${detail.cardLast4}` : ''}</Info>
              <Info label="Transaction date">{formatDateTime(detail.transactionDate)}</Info>
              <Info label="Bank">{detail.bankName}</Info>
              <Info label="Bank reference" mono>{detail.bankReference}</Info>
              <Info label="Bank notice date">{formatDate(s.bankNoticeDate)}</Info>
              <Info label="Follow-up date">{formatDate(s.followUpDate)}</Info>
              <Info label="Opened by">{detail.openedByName}</Info>
              {detail.debitedAmount !== null && detail.debitedAmount !== undefined && <Info label="Debited from wallet">{money(detail.debitedAmount)}</Info>}
              {detail.resolvedAt && <Info label="Decided on">{formatDateTime(detail.resolvedAt)}</Info>}
            </div>
          </div>

          {wallet && (
            <div className={`${card} p-5`}>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Banknote size={16} /> Merchant wallet</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Info label="Available balance">{money(wallet.availableBalance)}</Info>
                <Info label="Withdrawable now">{money(wallet.withdrawable)}</Info>
                <Info label="Held for chargebacks">{money(wallet.disputeHold)}</Info>
                <Info label="Admin lien">{money(wallet.lienAmount)}</Info>
              </div>
              {open && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  <Lock size={14} className="shrink-0" /> {money(s.lienAmount)} of this is held for this case.
                </div>
              )}
            </div>
          )}

          <div className={`${card} p-5`}>
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><FileText size={16} /> Files ({detail.attachments.length})</div>
            {detail.attachments.length === 0 && <div className="text-xs text-slate-400">No files on this case.</div>}
            <ul className="flex flex-col gap-2">
              {detail.attachments.map((a) => (
                <li key={a.id} className="text-xs text-slate-500">
                  <AttachmentLinks caseId={s.id} items={[a]} />
                  <div className="mt-0.5">{CATEGORY_LABEL[a.category] || a.category} · {a.uploadedByName || ACTOR_LABEL[a.uploadedByType]} · {fileSize(a.sizeBytes)} · {a.visibleToMerchant ? 'merchant can see' : 'internal'}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {modal === 'request' && <RequestDetailsModal detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'note' && <NoteModal detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'reply' && <NoteModal bankReply detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'bank' && <SendToBankModal detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'update' && <UpdateModal detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'won' && <ResolveModal outcome="WON" detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'lost' && <ResolveModal outcome="LOST" detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'cancel' && <CancelModal detail={detail} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'close' && <CloseModal detail={detail} onClose={() => setModal(null)} onDone={done} />}
    </div>
  );
};

export default ChargebackDetail;
