import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Download, FileText } from 'lucide-react';
import { Btn, PageHeader } from '../Employees/ui';
import { errorMessage, formatPeriod, myInvoiceApi } from './invoiceApi';
import { downloadInvoicePdf } from './invoicePdf';
import InvoiceView from './InvoiceView';

/** Merchant / franchise: one of my invoices. */
const MyInvoiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setInvoice(null);
    setError('');
    myInvoiceApi.get(id)
      .then((i) => { if (!cancelled) setInvoice(i); })
      .catch((e) => { if (!cancelled) setError(errorMessage(e, 'Could not load the invoice')); });
    return () => { cancelled = true; };
  }, [id]);

  if (error) return <div className="p-4 text-sm text-rose-600">{error}</div>;
  if (!invoice) return <div className="p-4 text-sm text-slate-400">Loading…</div>;

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={FileText} title={invoice.invoiceNumber} subtitle={formatPeriod(invoice.period)}>
        <Btn onClick={() => navigate('/dashboard/invoices')}><ArrowLeft size={16} /> Back</Btn>
        <Btn variant="primary" onClick={() => downloadInvoicePdf(invoice)}><Download size={16} /> Download PDF</Btn>
      </PageHeader>
      <InvoiceView invoice={invoice} />
    </div>
  );
};

export default MyInvoiceDetail;
