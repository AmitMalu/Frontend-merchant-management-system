import React, { useState } from 'react';
import { AlertTriangle, Lock, Mail } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, Checkbox, Modal, SelectInput, Switch, TextArea, TextInput } from '../Employees/ui';
import { chargebackApi, errorMessage, fileSize, money, PRIORITIES, todayIso } from './chargebackApi';
import { FilePicker } from './shared';

// The windows of the case page. Each one calls the server, and the server answers with the refreshed case, which is
// handed to onDone so the page redraws without another request.

const EMAIL = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/;

/** Runs the save, shows the server's message when it fails, and closes the window when it works. */
const useAction = (run, { success, onDone, failure }) => {
  const [saving, setSaving] = useState(false);
  const go = async () => {
    setSaving(true);
    try {
      const result = await run();
      if (success) toast.success(success);
      onDone(result);
    } catch (e) {
      toast.error(errorMessage(e, failure));
    } finally {
      setSaving(false);
    }
  };
  return [saving, go];
};

const Footer = ({ onClose, saving, children }) => (
  <div className="mt-5 flex justify-end gap-2">
    <Btn onClick={onClose} disabled={saving}>Cancel</Btn>
    {children}
  </div>
);

export const RequestDetailsModal = ({ detail, onClose, onDone }) => {
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState([]);
  const [saving, go] = useAction(() => chargebackApi.requestDetails(detail.summary.id, message.trim(), files),
    { success: 'The merchant has been asked for details.', onDone, failure: 'Could not send the request' });
  return (
    <Modal title="Ask the merchant for details" size="lg" onClose={() => !saving && onClose()}>
      <p className="mb-3 text-sm text-slate-600">The merchant gets an alert and an email, and can reply with details and proof. The status becomes <b>Evidence Required</b>.</p>
      <TextArea label="What do you need from the merchant? *" rows={4} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} />
      <div className="mt-3"><FilePicker label="Attach files for the merchant (optional)" value={files} onChange={setFiles} /></div>
      <Footer onClose={onClose} saving={saving}>
        <Btn variant="primary" loading={saving} disabled={!message.trim()} onClick={go}>Send request</Btn>
      </Footer>
    </Modal>
  );
};

/** Adds a note or proof; it can be internal or shown to the merchant. */
export const NoteModal = ({ detail, onClose, onDone, bankReply = false }) => {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const [files, setFiles] = useState([]);
  const call = bankReply ? chargebackApi.bankReply : chargebackApi.addNote;
  const [saving, go] = useAction(() => call(detail.summary.id, message.trim(), visible, files),
    { success: bankReply ? 'The bank’s reply was recorded.' : 'Saved.', onDone, failure: 'Could not save' });
  const ready = bankReply ? !!message.trim() : !!message.trim() || files.length > 0;
  return (
    <Modal title={bankReply ? 'Record the bank’s reply' : 'Add a note or proof'} size="lg" onClose={() => !saving && onClose()}>
      <p className="mb-3 text-sm text-slate-600">
        {bankReply
          ? 'Write down what the bank answered by email and attach its files. This is kept internal unless you switch it on below.'
          : 'A note or proof file added here is kept on the case. Switch it on if the merchant should see it.'}
      </p>
      <TextArea label={bankReply ? 'What the bank replied *' : 'Note'} rows={4} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} />
      <div className="mt-3"><FilePicker label="Files (optional)" value={files} onChange={setFiles} /></div>
      <div className="mt-3"><Switch label="The merchant can see this (they are also told by email)" checked={visible} onChange={setVisible} /></div>
      <Footer onClose={onClose} saving={saving}>
        <Btn variant="primary" loading={saving} disabled={!ready} onClick={go}>{bankReply ? 'Record reply' : 'Save'}</Btn>
      </Footer>
    </Modal>
  );
};

const splitEmails = (text) => text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);

export const SendToBankModal = ({ detail, onClose, onDone }) => {
  const s = detail.summary;
  const existing = detail.attachments;
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState(`Chargeback ${s.caseNumber}${detail.bankReference ? ` - Ref ${detail.bankReference}` : ''}`);
  const [message, setMessage] = useState('');
  const [picked, setPicked] = useState(() => existing.filter((a) => a.category === 'MERCHANT_PROOF').map((a) => a.id));
  const [files, setFiles] = useState([]);
  const [problem, setProblem] = useState('');

  const total = existing.filter((a) => picked.includes(a.id)).reduce((n, a) => n + a.sizeBytes, 0) + files.reduce((n, f) => n + f.size, 0);
  const tooBig = total > 15 * 1024 * 1024;

  const [saving, go] = useAction(() => chargebackApi.sendToBank(s.id,
    { to: splitEmails(to), cc: splitEmails(cc), subject: subject.trim(), message: message.trim(), attachmentIds: picked }, files),
  { success: 'The email was sent to the bank.', onDone, failure: 'Could not send the email' });

  const check = () => {
    const bad = [...splitEmails(to), ...splitEmails(cc)].find((e) => !EMAIL.test(e));
    if (bad) { setProblem(`"${bad}" is not a valid email address.`); return; }
    if (!message.trim()) { setProblem('Write the message for the bank.'); return; }
    if (tooBig) { setProblem('The files are too large to send in one email (15 MB in total).'); return; }
    setProblem('');
    go();
  };

  return (
    <Modal title="Send the details to the bank" size="xl" onClose={() => !saving && onClose()}>
      <div className="mb-3 flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-800">
        <Mail size={18} className="mt-0.5 shrink-0" />
        <span>This sends a real email from the system to the bank, with the files you choose. The merchant only sees that the details were sent, not the email. The status becomes <b>Responded</b>. The bank's answer comes to your own email, so record it with “Record bank reply”.</span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextInput label="To (bank's email)" value={to} placeholder="bank@example.com" onChange={(e) => setTo(e.target.value)}
          hint="Separate several with commas. Leave empty to use the default bank address, if one is set." />
        <TextInput label="Cc (optional)" value={cc} onChange={(e) => setCc(e.target.value)} />
      </div>
      <div className="mt-4"><TextInput label="Subject" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} /></div>
      <div className="mt-4"><TextArea label="Message *" rows={6} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)}
        hint="The case number, bank reference, transaction, RRN and amount are added under your message automatically." /></div>

      <div className="mt-4">
        <div className="mb-1 text-sm font-medium text-slate-700">Files already on the case</div>
        {existing.length === 0 && <div className="text-xs text-slate-400">No files on this case yet.</div>}
        <div className="flex flex-col gap-1">
          {existing.map((a) => (
            <Checkbox key={a.id} small checked={picked.includes(a.id)} onChange={(on) => setPicked((p) => (on ? [...p, a.id] : p.filter((x) => x !== a.id)))}
              label={`${a.fileName} (${fileSize(a.sizeBytes)}) · ${a.category === 'MERCHANT_PROOF' ? 'from the merchant' : a.category === 'BANK_NOTICE' ? 'bank notice' : 'added by admin'}`} />
          ))}
        </div>
      </div>
      <div className="mt-3"><FilePicker label="Add new files for the bank (optional)" value={files} onChange={setFiles} /></div>
      <div className={`mt-2 text-xs ${tooBig ? 'font-semibold text-rose-600' : 'text-slate-400'}`}>Attachments: {fileSize(total)} of 15 MB</div>
      {problem && <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{problem}</div>}
      <Footer onClose={onClose} saving={saving}>
        <Btn variant="primary" loading={saving} onClick={check}><Mail size={16} /> Send email</Btn>
      </Footer>
    </Modal>
  );
};

export const UpdateModal = ({ detail, onClose, onDone }) => {
  const s = detail.summary;
  const [priority, setPriority] = useState(s.priority);
  const [followUpDate, setFollowUpDate] = useState(s.followUpDate || '');
  const [bankName, setBankName] = useState(detail.bankName || '');
  const [bankReference, setBankReference] = useState(detail.bankReference || '');
  const [saving, go] = useAction(() => chargebackApi.update(s.id, {
    priority, followUpDate: followUpDate || null, bankName, bankReference,
  }), { success: 'The case was updated.', onDone, failure: 'Could not update the case' });
  return (
    <Modal title={`Edit ${s.caseNumber}`} size="md" onClose={() => !saving && onClose()}>
      <div className="flex flex-col gap-4">
        <SelectInput label="Priority" value={priority} options={PRIORITIES} onChange={(e) => setPriority(e.target.value)} />
        <TextInput label="Follow-up date" type="date" min={todayIso()} value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)}
          hint="The bank gives no fixed time, so this is when to chase it. The case shows “Due soon” near this date." />
        <TextInput label="Bank name" maxLength={150} value={bankName} onChange={(e) => setBankName(e.target.value)} />
        <TextInput label="Bank's case number / reference" maxLength={100} value={bankReference} onChange={(e) => setBankReference(e.target.value)} />
      </div>
      <Footer onClose={onClose} saving={saving}><Btn variant="primary" loading={saving} onClick={go}>Save</Btn></Footer>
    </Modal>
  );
};

/** The money decision: WON releases the hold, LOST debits the wallet. Both are shown in plain words before the click. */
export const ResolveModal = ({ detail, outcome, onClose, onDone }) => {
  const s = detail.summary;
  const won = outcome === 'WON';
  const [message, setMessage] = useState('');
  const [sure, setSure] = useState(false);
  const available = detail.wallet?.availableBalance;
  const after = available === undefined || available === null ? null : Number(available) - Number(s.lienAmount);
  const [saving, go] = useAction(() => chargebackApi.resolve(s.id, outcome, message.trim()),
    { success: won ? 'The case is won and the hold is released.' : 'The case is lost and the wallet was debited.', onDone, failure: 'Could not save the decision' });
  return (
    <Modal title={won ? 'The bank settled in the merchant’s favour' : 'The bank rejected the dispute'} size="md" onClose={() => !saving && onClose()}>
      <div className={`flex items-start gap-2 rounded-lg p-3 text-sm ${won ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
        {won ? <Lock size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
        {won ? (
          <span>The hold of <b>{money(s.lienAmount)}</b> on <b>{s.merchantName}</b>'s wallet is released. No money moves, and the merchant can use it again. The merchant is told.</span>
        ) : (
          <span><b>{money(s.lienAmount)}</b> is debited from <b>{s.merchantName}</b>'s wallet and the hold is released.
            {after !== null && <> The balance goes from <b>{money(available)}</b> to <b>{money(after)}</b>{after < 0 ? ', which is negative' : ''}.</>} This cannot be undone. The merchant is told.</span>
        )}
      </div>
      <div className="mt-4"><TextArea label="Note for the case (the merchant sees it)" rows={3} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
      {!won && <div className="mt-3"><Checkbox checked={sure} onChange={setSure} label="I understand the wallet will be debited and this cannot be undone." /></div>}
      <Footer onClose={onClose} saving={saving}>
        <Btn variant={won ? 'primary' : 'danger'} loading={saving} disabled={!won && !sure} onClick={go}>
          {won ? 'Release the hold (Won)' : 'Debit the wallet (Lost)'}
        </Btn>
      </Footer>
    </Modal>
  );
};

export const CancelModal = ({ detail, onClose, onDone }) => {
  const s = detail.summary;
  const [reason, setReason] = useState('');
  const [saving, go] = useAction(() => chargebackApi.cancel(s.id, reason.trim()),
    { success: 'The case was cancelled and the hold released.', onDone, failure: 'Could not cancel the case' });
  return (
    <Modal title={`Cancel ${s.caseNumber}`} size="md" onClose={() => !saving && onClose()}>
      <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
        Use this only for a case opened by mistake. The hold of <b>{money(s.lienAmount)}</b> is released, no money moves, and the case is closed. The merchant is told.
      </div>
      <div className="mt-4"><TextArea label="Why is it cancelled? *" rows={3} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      <Footer onClose={onClose} saving={saving}>
        <Btn variant="danger" loading={saving} disabled={!reason.trim()} onClick={go}>Cancel the case</Btn>
      </Footer>
    </Modal>
  );
};

export const CloseModal = ({ detail, onClose, onDone }) => {
  const s = detail.summary;
  const [saving, go] = useAction(() => chargebackApi.close(s.id), { success: 'The case is closed.', onDone, failure: 'Could not close the case' });
  return (
    <Modal title={`Close ${s.caseNumber}`} size="md" onClose={() => !saving && onClose()}>
      <p className="text-sm text-slate-600">The case is finished and nothing more can be added to it. Its history and files are kept.</p>
      <Footer onClose={onClose} saving={saving}><Btn variant="primary" loading={saving} onClick={go}>Close the case</Btn></Footer>
    </Modal>
  );
};

