import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Btn, Checkbox, Modal, SelectInput, TextArea, TextInput } from '../Employees/ui';
import { errorMessage, formatPeriod, invoiceApi, money, NOTE_LABEL } from './invoiceApi';

const newRequestId = () => window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Make a credit or debit note. With "invoiceId" it is for that invoice; without, the admin first picks an issued
 * invoice. The last step asks again, because a note cannot be edited or deleted.
 */
const NoteModal = ({ invoiceId: fixedInvoiceId, onClose, onCreated }) => {
  const [search, setSearch] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [picked, setPicked] = useState('');
  const [type, setType] = useState('CREDIT');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [toWallet, setToWallet] = useState(false);
  const [preview, setPreview] = useState(null);
  const [problem, setProblem] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const invoiceId = fixedInvoiceId || picked;
  const returnToWallet = type === 'CREDIT' && toWallet && !!preview?.canReturnToWallet;
  // One id per form as filled in: sending the same form twice (double click, lost reply) makes one note.
  const requestId = useMemo(newRequestId, [invoiceId, type, amount, reason, returnToWallet]);

  useEffect(() => {
    if (fixedInvoiceId) return undefined;
    let cancelled = false;
    const t = setTimeout(() => {
      invoiceApi.list({ status: 'ISSUED', q: search.trim(), size: 50 })
        .then((r) => { if (!cancelled) setInvoices(r.items); })
        .catch((e) => toast.error(errorMessage(e, 'Could not load the invoices')));
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
  }, [fixedInvoiceId, search]);

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    setProblem('');
    if (!invoiceId || !(Number(amount) > 0)) return undefined;
    const t = setTimeout(() => {
      invoiceApi.previewNote(invoiceId, type, amount)
        .then((p) => { if (!cancelled) setPreview(p); })
        .catch((e) => { if (!cancelled) setProblem(errorMessage(e, 'Could not work out the note')); });
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
  }, [invoiceId, type, amount]);

  const tooMuch = preview && type === 'CREDIT' && Number(amount) > Number(preview.creditable);
  const ready = !!preview && !tooMuch && reason.trim().length >= 3;

  const create = async () => {
    setSaving(true);
    try {
      const note = await invoiceApi.createNote(invoiceId, {
        type, amount, reason: reason.trim(), returnToWallet, requestId,
      });
      toast.success(`${NOTE_LABEL[note.type]} ${note.noteNumber} created`);
      onCreated(note);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not create the note'));
      setSaving(false);
      setConfirming(false);
    }
  };

  if (confirming) {
    return (
      <Modal title={`Create this ${NOTE_LABEL[type].toLowerCase()}?`} size="md" onClose={() => !saving && setConfirming(false)}>
        <p className="text-sm text-slate-700">
          {NOTE_LABEL[type]} of <b>{money(preview.total)}</b> including GST.
          {returnToWallet && <> <b>{money(preview.total)}</b> will be added to the customer’s wallet now.</>}
          {type === 'CREDIT' && !returnToWallet && ' No money is added to the wallet.'}
          {type === 'DEBIT' && ' No money is taken from the wallet.'}
        </p>
        <p className="mt-2 text-sm text-slate-500">A note cannot be edited or deleted afterwards.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Btn onClick={() => setConfirming(false)} disabled={saving}>Back</Btn>
          <Btn variant="primary" onClick={create} loading={saving}>Create {NOTE_LABEL[type]}</Btn>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Credit / Debit Note" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {!fixedInvoiceId && (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput label="Find invoice" value={search} placeholder="Name or invoice number"
              onChange={(e) => setSearch(e.target.value)} />
            <SelectInput label="Invoice" placeholder="Select an issued invoice…" value={picked}
              onChange={(e) => setPicked(e.target.value)}
              options={invoices.map((i) => ({ value: String(i.id), label: `${i.invoiceNumber} • ${i.customerName} • ${formatPeriod(i.period)} • ${money(i.total)}` }))} />
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectInput label="Note type" value={type} onChange={(e) => setType(e.target.value)}
            options={[{ value: 'CREDIT', label: 'Credit note (reduce)' }, { value: 'DEBIT', label: 'Debit note (add)' }]} />
          <TextInput label="Amount including GST (₹)" type="number" min="0.01" step="0.01" value={amount}
            onChange={(e) => setAmount(e.target.value)} />
        </div>
        <TextArea label="Reason (printed on the note)" value={reason} maxLength={250} onChange={(e) => setReason(e.target.value)} />

        {problem && <div className="text-sm text-rose-600">{problem}</div>}
        {preview && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <div className="flex justify-between text-slate-500"><span>Taxable value</span><span>{money(preview.taxable)}</span></div>
            <div className="flex justify-between text-slate-500">
              <span>GST inside the amount</span>
              <span>{money(Number(preview.cgst) + Number(preview.sgst) + Number(preview.igst))}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2"><span>Invoice now (with earlier notes)</span><span>{money(preview.netBefore)}</span></div>
            {!tooMuch && <div className="flex justify-between font-semibold text-slate-900"><span>After this note</span><span>{money(preview.netAfter)}</span></div>}
            {tooMuch && <div className="mt-1 text-rose-600">A credit note can be at most {money(preview.creditable)}.</div>}
          </div>
        )}

        {type === 'CREDIT' && preview && (
          <div>
            <Checkbox label="Also return this money to the customer's wallet" checked={returnToWallet}
              disabled={!preview.canReturnToWallet} onChange={setToWallet} />
            {!preview.canReturnToWallet && <div className="mt-1 text-xs text-slate-500">You need the Wallet Adjustment permission to do this.</div>}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={() => setConfirming(true)} disabled={!ready}>Continue</Btn>
        </div>
      </div>
    </Modal>
  );
};

export default NoteModal;
