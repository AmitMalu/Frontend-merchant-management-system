import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Btn, Modal, SelectInput } from '../Employees/ui';
import { errorMessage, invoiceApi, money, monthValue } from './invoiceApi';

/** Choose the customer and month, see what the invoice would hold, then make a draft. */
const GenerateInvoiceModal = ({ onClose, onOpen }) => {
  const [type, setType] = useState('MERCHANT');
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [period, setPeriod] = useState(monthValue(-1));
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setCustomers([]);
    setCustomerId('');
    invoiceApi.customers(type)
      .then((list) => { if (!cancelled) setCustomers(list); })
      .catch((e) => toast.error(errorMessage(e, 'Could not load the customers')));
    return () => { cancelled = true; };
  }, [type]);

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    if (!customerId || !period) return undefined;
    setLoading(true);
    invoiceApi.preview(type, customerId, period)
      .then((p) => { if (!cancelled) setPreview(p); })
      .catch((e) => { if (!cancelled) toast.error(errorMessage(e, 'Could not work out the charges')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [type, customerId, period]);

  const create = async () => {
    setSaving(true);
    try {
      const invoice = await invoiceApi.create({ customerType: type, customerId: Number(customerId), period });
      toast.success('Draft invoice created');
      onOpen(invoice.id);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not create the invoice'));
      setSaving(false);
    }
  };

  const igst = preview && Number(preview.totals.igst) > 0;

  return (
    <Modal title="Generate Invoice" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SelectInput label="Customer type" value={type} onChange={(e) => setType(e.target.value)}
            options={[{ value: 'MERCHANT', label: 'Merchant' }, { value: 'FRANCHISE', label: 'Franchise' }]} />
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-700">Billing month</span>
            <input type="month" value={period} max={monthValue(0)} onChange={(e) => setPeriod(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
          </label>
        </div>
        <SelectInput label={type === 'MERCHANT' ? 'Merchant' : 'Franchise'} placeholder="Select…" value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          options={customers.map((c) => ({ value: String(c.id), label: `${c.name || 'No name'} (#${c.id})` }))} />

        {loading && <div className="text-sm text-slate-400">Working out the charges…</div>}

        {preview && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            {preview.lines.length === 0 && <div className="text-slate-500">No charges were taken from this customer in this month.</div>}
            {preview.lines.map((l) => (
              <div key={l.serviceType} className="flex justify-between gap-3 py-0.5">
                <span className="text-slate-600">{l.description} <span className="text-slate-400">× {l.count}</span></span>
                <span className="font-medium">{money(l.total)}</span>
              </div>
            ))}
            {preview.lines.length > 0 && (
              <div className="mt-2 border-t border-slate-200 pt-2">
                <div className="flex justify-between text-slate-500"><span>Taxable value</span><span>{money(preview.totals.taxable)}</span></div>
                <div className="flex justify-between text-slate-500">
                  <span>GST {Number(preview.gstRate)}% inside the charges ({igst ? 'IGST' : 'CGST + SGST'})</span>
                  <span>{money(Number(preview.totals.cgst) + Number(preview.totals.sgst) + Number(preview.totals.igst))}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-900"><span>Invoice total</span><span>{money(preview.totals.total)}</span></div>
              </div>
            )}
          </div>
        )}

        {preview?.warnings?.length > 0 && preview.lines.length > 0 && (
          <ul className="list-disc rounded-lg bg-amber-50 py-2 pl-8 pr-3 text-xs text-amber-800">
            {preview.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        )}

        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          {preview?.existingInvoiceId
            ? <Btn variant="primary" onClick={() => onOpen(preview.existingInvoiceId)}>Open the existing invoice</Btn>
            : <Btn variant="primary" onClick={create} loading={saving} disabled={!preview?.canCreate}>Create Draft</Btn>}
        </div>
      </div>
    </Modal>
  );
};

export default GenerateInvoiceModal;
