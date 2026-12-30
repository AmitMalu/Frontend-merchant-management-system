import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Download, FileText, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, PageHeader, td, th } from '../Employees/ui';
import { errorMessage, formatDate, formatPeriod, money, myInvoiceApi } from './invoiceApi';
import { downloadInvoicePdf } from './invoicePdf';

const PAGE_SIZE = 12;

/** Merchant / franchise: the invoices issued to me. */
const MyInvoices = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await myInvoiceApi.list({ page, size: PAGE_SIZE });
      setRows(result.items);
      setTotal(result.total);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load your invoices'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const download = async (e, id) => {
    e.stopPropagation();
    setDownloading(id);
    try {
      downloadInvoicePdf(await myInvoiceApi.get(id));
    } catch (err) {
      toast.error(errorMessage(err, 'Could not download the invoice'));
    } finally {
      setDownloading(null);
    }
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={FileText} title="My Invoices" subtitle="GST invoices for the charges you paid, one per month.">
        <Btn onClick={load} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
      </PageHeader>

      <div className={card}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Invoice</th><th className={th}>Month</th><th className={th}>Taxable value</th>
                <th className={th}>GST</th><th className={th}>Total</th><th className={th}>PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : 'No invoices yet.'}
                </td></tr>
              )}
              {rows.map((i) => (
                <tr key={i.id} onClick={() => navigate(`/dashboard/invoices/${i.id}`)} className="cursor-pointer hover:bg-slate-50/70">
                  <td className={td}>
                    <div className="font-mono text-xs font-semibold text-sky-700">{i.invoiceNumber}</div>
                    <div className="text-xs text-slate-400">{formatDate(i.invoiceDate)}</div>
                  </td>
                  <td className={td}>{formatPeriod(i.period)}</td>
                  <td className={td}>{money(i.taxable)}</td>
                  <td className={td}>{money(i.gst)}</td>
                  <td className={`${td} font-semibold`}>{money(i.total)}</td>
                  <td className={td}>
                    <Btn variant="subtle" onClick={(e) => download(e, i.id)} loading={downloading === i.id}>
                      <Download size={15} /> Download
                    </Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <div className="text-xs text-slate-500">
            {total === 0 ? 'No records' : `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} of ${total} invoices`}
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

export default MyInvoices;
