import React from 'react';
import { Download } from 'lucide-react';
import { Btn, card, td, th } from '../Employees/ui';
import { formatDate, money, NOTE_LABEL, placeOfSupply } from './invoiceApi';
import { downloadNotePdf } from './invoicePdf';

// The body of one invoice. Used by the admin and by the merchant / franchise, so both see the same thing.

const Party = ({ title, party, unregistered }) => (
  <div className={`${card} p-4 text-sm`}>
    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{title}</div>
    <div className="mt-1 font-semibold text-slate-900">{party.name || '-'}</div>
    {party.tradeName && party.tradeName !== party.name && <div className="text-slate-600">{party.tradeName}</div>}
    <div className="text-slate-600">{party.address || 'No address on file'}</div>
    <div className="mt-1 text-slate-700">GSTIN: <span className="font-mono">{party.gstin || unregistered}</span></div>
    {party.pan && <div className="text-slate-700">PAN: <span className="font-mono">{party.pan}</span></div>}
    {(party.phone || party.email) && <div className="text-slate-500">{[party.phone, party.email].filter(Boolean).join(' • ')}</div>}
  </div>
);

const Amount = ({ label, value, strong }) => (
  <div className={`flex justify-between py-1 ${strong ? 'border-t border-slate-200 pt-2 text-base font-bold text-slate-900' : 'text-slate-600'}`}>
    <span>{label}</span><span>{money(value)}</span>
  </div>
);

/** "children" adds lines under the date and place of supply (the admin's history of the invoice). */
const InvoiceView = ({ invoice, children }) => {
  const igst = Number(invoice.totals.igst) > 0;
  const rate = Number(invoice.gstRate);

  return (
    <>
      {invoice.logo && <img src={invoice.logo} alt="Company logo" className="h-14 max-w-[220px] self-start object-contain" />}
      <div className="grid gap-3 md:grid-cols-2">
        <Party title="Billed to" party={invoice.buyer} unregistered="Unregistered" />
        <Party title="Issued by" party={invoice.seller} unregistered="Not filled in" />
      </div>

      <div className={card}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Description</th><th className={th}>SAC</th><th className={th}>Count</th>
                <th className={th}>Taxable</th>
                {igst ? <th className={th}>IGST</th> : <><th className={th}>CGST</th><th className={th}>SGST</th></>}
                <th className={th}>Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.lines.map((l) => (
                <tr key={l.serviceType}>
                  <td className={td}>{l.description}</td>
                  <td className={`${td} font-mono text-xs`}>{invoice.sacCode || '-'}</td>
                  <td className={td}>{l.count}</td>
                  <td className={td}>{money(l.taxable)}</td>
                  {igst ? <td className={td}>{money(l.igst)}</td> : <><td className={td}>{money(l.cgst)}</td><td className={td}>{money(l.sgst)}</td></>}
                  <td className={`${td} font-semibold`}>{money(l.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className={`${card} p-4 text-sm`}>
          <Amount label="Taxable value" value={invoice.totals.taxable} />
          {igst ? <Amount label={`IGST @ ${rate}%`} value={invoice.totals.igst} />
            : <><Amount label={`CGST @ ${rate / 2}%`} value={invoice.totals.cgst} /><Amount label={`SGST @ ${rate / 2}%`} value={invoice.totals.sgst} /></>}
          <Amount label="Invoice total" value={invoice.totals.total} strong />
          <div className="mt-1 text-xs text-slate-500">These charges include GST and were already collected.</div>
        </div>
        <div className={`${card} p-4 text-sm text-slate-600`}>
          <div>Invoice date: <span className="font-medium text-slate-900">{formatDate(invoice.invoiceDate)}</span></div>
          <div>Place of supply: <span className="font-medium text-slate-900">{placeOfSupply(invoice.placeOfSupplyCode)}</span></div>
          {children}
        </div>
      </div>

      {invoice.notes?.length > 0 && (
        <div className={card}>
          <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">Credit and debit notes</div>
          <ul className="divide-y divide-slate-100">
            {invoice.notes.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <span className="font-mono text-xs font-semibold text-sky-700">{n.noteNumber}</span>
                  <span className="ml-2 text-slate-500">{NOTE_LABEL[n.type]} • {formatDate(n.noteDate)}</span>
                  <div className="text-slate-700">{n.reason}</div>
                  {n.walletReturned && <div className="text-xs text-emerald-700">Returned to the wallet</div>}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-semibold ${n.type === 'CREDIT' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {n.type === 'CREDIT' ? '−' : '+'} {money(n.total)}
                  </span>
                  <Btn variant="subtle" onClick={() => downloadNotePdf(n, invoice)}><Download size={15} /> PDF</Btn>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
};

export default InvoiceView;
