import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, CheckCircle2, Download, FilePlus, FileText, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, Modal, NoAccess, PageHeader } from '../Employees/ui';
import { canHandleInvoices, errorMessage, formatDateTime, formatPeriod, invoiceApi } from './invoiceApi';
import { downloadInvoicePdf } from './invoicePdf';
import { StatusPill } from './InvoicesList';
import InvoiceView from './InvoiceView';
import NoteModal from './NoteModal';

/** One invoice: who, what, the GST, and (for a draft) issuing or deleting it. */
const InvoiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const allowed = canHandleInvoices();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    invoiceApi.get(id).then((i) => { setInvoice(i); setError(''); })
      .catch((e) => setError(errorMessage(e, 'Could not load the invoice')));
  }, [id]);

  useEffect(() => { if (allowed) load(); }, [allowed, load]);

  if (!allowed) return <NoAccess text="You need the Invoice Management permission to see this page." />;
  if (error) return <div className="p-4 text-sm text-rose-600">{error}</div>;
  if (!invoice) return <div className="p-4 text-sm text-slate-400">Loading…</div>;

  const draft = invoice.status === 'DRAFT';

  const run = async () => {
    setBusy(true);
    try {
      if (confirm === 'issue') {
        const issued = await invoiceApi.issue(invoice.id);
        setInvoice(issued);
        toast.success(`Invoice ${issued.invoiceNumber} issued`);
      } else {
        await invoiceApi.remove(invoice.id);
        toast.success('Draft deleted');
        navigate('/dashboard/invoices');
      }
    } catch (e) {
      toast.error(errorMessage(e, confirm === 'issue' ? 'Could not issue the invoice' : 'Could not delete the draft'));
      load();
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={FileText} title={invoice.invoiceNumber || 'Draft invoice'}
        subtitle={`${invoice.buyer.tradeName || invoice.buyer.name} • ${formatPeriod(invoice.period)}`}>
        <span className="self-center"><StatusPill status={invoice.status} /></span>
        <Btn onClick={() => navigate('/dashboard/invoices')}><ArrowLeft size={16} /> Back</Btn>
        <Btn onClick={() => downloadInvoicePdf(invoice)}><Download size={16} /> {draft ? 'Preview PDF' : 'Download PDF'}</Btn>
        {!draft && <Btn variant="primary" onClick={() => setAdding(true)}><FilePlus size={16} /> Credit / Debit Note</Btn>}
        {draft && <Btn variant="danger" onClick={() => setConfirm('delete')}><Trash2 size={16} /> Delete Draft</Btn>}
        {draft && (
          <Btn variant="primary" onClick={() => setConfirm('issue')} disabled={invoice.blockers.length > 0}>
            <CheckCircle2 size={16} /> Issue Invoice
          </Btn>
        )}
      </PageHeader>

      {draft && invoice.blockers.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <div className="font-semibold">This draft cannot be issued yet:</div>
          <ul className="list-disc pl-5">{invoice.blockers.map((b) => <li key={b}>{b}</li>)}</ul>
        </div>
      )}
      {draft && invoice.warnings.length > 0 && (
        <ul className="list-disc rounded-lg bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-600">
          {invoice.warnings.map((w) => <li key={w}>{w}</li>)}
        </ul>
      )}

      <InvoiceView invoice={invoice}>
        <div className="mt-2 border-t border-slate-100 pt-2">Draft made by {invoice.createdBy} on {formatDateTime(invoice.createdAt)}</div>
        {invoice.issuedAt && <div>Issued by {invoice.issuedBy} on {formatDateTime(invoice.issuedAt)}</div>}
      </InvoiceView>

      {adding && (
        <NoteModal invoiceId={invoice.id} onClose={() => setAdding(false)}
          onCreated={() => { setAdding(false); load(); }} />
      )}

      {confirm && (
        <Modal title={confirm === 'issue' ? 'Issue this invoice?' : 'Delete this draft?'} size="md" onClose={() => setConfirm(null)}>
          <p className="text-sm text-slate-600">
            {confirm === 'issue'
              ? 'It gets an invoice number and becomes final. It cannot be edited or deleted afterwards.'
              : 'The draft is removed. You can generate it again.'}
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Btn onClick={() => setConfirm(null)}>Cancel</Btn>
            <Btn variant={confirm === 'issue' ? 'primary' : 'danger'} onClick={run} loading={busy}>
              {confirm === 'issue' ? 'Issue Invoice' : 'Delete Draft'}
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default InvoiceDetail;
