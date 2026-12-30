import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Save, Settings, Trash2, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, NoAccess, PageHeader, TextArea, TextInput } from '../Employees/ui';
import { canHandleInvoices, errorMessage, invoiceApi } from './invoiceApi';

/** Our company's details, printed on every invoice. */
const InvoiceSettings = () => {
  const navigate = useNavigate();
  const allowed = canHandleInvoices();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  // only a newly chosen or removed logo is sent; otherwise the saved one stays
  const [logoChanged, setLogoChanged] = useState(false);

  useEffect(() => {
    if (!allowed) return;
    invoiceApi.settings().then(setForm).catch((e) => toast.error(errorMessage(e, 'Could not load the settings')));
  }, [allowed]);

  if (!allowed) return <NoAccess text="You need the Invoice Management permission to see this page." />;
  if (!form) return <div className="p-4 text-sm text-slate-400">Loading…</div>;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const chooseLogo = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) return toast.error('The logo must be a PNG or JPG picture.');
    if (file.size > 500 * 1024) return toast.error('The logo can be at most 500 KB.');
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({ ...f, logo: reader.result }));
      setLogoChanged(true);
    };
    reader.onerror = () => toast.error('The file could not be read.');
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    setForm((f) => ({ ...f, logo: null }));
    setLogoChanged(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const { legalName, address, gstin, sacCode, numberPrefix } = form;
      const logo = logoChanged ? form.logo || '' : null;
      setForm(await invoiceApi.saveSettings({ legalName, address, gstin, sacCode, numberPrefix, logo }));
      setLogoChanged(false);
      toast.success('Saved');
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Settings} title="Invoice Settings" subtitle="The company details printed on invoices.">
        <Btn onClick={() => navigate('/dashboard/invoices')}><ArrowLeft size={16} /> Invoices</Btn>
      </PageHeader>

      {!form.ready && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Invoices can be prepared as drafts, but not issued until these are filled in: {form.missing.join(', ')}.
        </div>
      )}

      <div className={`${card} flex max-w-2xl flex-col gap-3 p-4`}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-20 w-48 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2">
            {form.logo
              ? <img src={form.logo} alt="Company logo" className="max-h-full max-w-full object-contain" />
              : <span className="text-xs text-slate-400">No logo</span>}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
                <Upload size={16} /> {form.logo ? 'Change logo' : 'Upload logo'}
                <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={chooseLogo} />
              </label>
              {form.logo && <Btn variant="subtle" onClick={removeLogo}><Trash2 size={16} /> Remove</Btn>}
            </div>
            <span className="text-xs text-slate-400">PNG or JPG, up to 500 KB. Press Save to keep it.</span>
          </div>
        </div>
        <TextInput label="Company legal name" required value={form.legalName || ''} onChange={set('legalName')} />
        <TextArea label="Registered address" value={form.address || ''} onChange={set('address')} />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label="Company GSTIN" required value={form.gstin || ''} maxLength={15} placeholder="19ABCDE1234F1Z5"
            onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} />
          <TextInput label="SAC code" required value={form.sacCode || ''} maxLength={8} hint="Ask your CA" onChange={set('sacCode')} />
          <TextInput label="Invoice number prefix" value={form.numberPrefix || ''} maxLength={3}
            hint={`Numbers look like ${form.numberPrefix || 'UP'}/26-27/000001`}
            onChange={(e) => setForm({ ...form, numberPrefix: e.target.value.toUpperCase() })} />
          <TextInput label="GST rate (%)" value={Number(form.gstRate)} disabled hint="Taken from Taxes Manage" />
        </div>
        <div className="flex justify-end">
          <Btn variant="primary" onClick={save} loading={saving}><Save size={16} /> Save</Btn>
        </div>
      </div>
    </div>
  );
};

export default InvoiceSettings;
