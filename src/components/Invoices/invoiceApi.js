import api from '../../constants/API/axiosInstance';
import { flattenPermissions } from '../layout/permissionHelper';

// Invoice API for the admin side (backend: /admin/invoices).
const BASE = '/admin/invoices';

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));
const data = (p) => p.then((r) => r.data);

export const invoiceApi = {
  summary: () => data(api.get(`${BASE}/summary`)),
  list: (params) => data(api.get(BASE, { params: clean(params) })),
  customers: (type) => data(api.get(`${BASE}/customers`, { params: { type } })),
  preview: (customerType, customerId, period) =>
    data(api.get(`${BASE}/preview`, { params: { customerType, customerId, period } })),
  get: (id) => data(api.get(`${BASE}/${id}`)),
  create: (body) => data(api.post(BASE, body)),
  issue: (id) => data(api.post(`${BASE}/${id}/issue`)),
  remove: (id) => data(api.delete(`${BASE}/${id}`)),
  settings: () => data(api.get(`${BASE}/settings`)),
  saveSettings: (body) => data(api.put(`${BASE}/settings`, body)),
  notes: (params) => data(api.get(`${BASE}/notes`, { params: clean(params) })),
  previewNote: (id, type, amount) => data(api.get(`${BASE}/${id}/notes/preview`, { params: { type, amount } })),
  createNote: (id, body) => data(api.post(`${BASE}/${id}/notes`, body)),
  taxSummary: (from, to) => data(api.get(`${BASE}/tax-summary`, { params: { from, to } })),
  uninvoiced: (period) => data(api.get(`${BASE}/tax-summary/uninvoiced`, { params: { period } })),
  tds: (year) => data(api.get(`${BASE}/tds`, { params: { year } })),
  markDeducted: (franchiseId, period, body) => data(api.post(`${BASE}/tds/${franchiseId}/${period}/deducted`, body)),
  undoDeducted: (franchiseId, period) => data(api.delete(`${BASE}/tds/${franchiseId}/${period}/deducted`)),
  saveCertificate: (franchiseId, period, number, file) => {
    const form = new FormData();
    form.append('number', number);
    if (file) form.append('file', file);
    return data(api.post(`${BASE}/tds/${franchiseId}/${period}/certificate`, form, { headers: { 'Content-Type': 'multipart/form-data' } }));
  },
  certificateFile: (franchiseId, period) =>
    data(api.get(`${BASE}/tds/${franchiseId}/${period}/certificate`, { responseType: 'blob' })),
};

// The logged-in merchant's or franchise's own issued invoices (backend: /invoices/my).
export const myInvoiceApi = {
  list: (params) => data(api.get('/invoices/my', { params: clean(params) })),
  get: (id) => data(api.get(`/invoices/my/${id}`)),
};

const userType = () => (localStorage.getItem('userType') || '').toLowerCase();

/** For the screen only; the server checks the permission again. */
export const canHandleInvoices = () => {
  if (userType() === 'super_admin') return true;
  if (userType() !== 'admin') return false;
  try {
    return flattenPermissions(JSON.parse(localStorage.getItem('permissions') || '[]')).has('Invoice Management');
  } catch {
    return false;
  }
};

export const errorMessage = (err, fallback) => {
  const d = err?.response?.data;
  if (d?.fieldMessages?.length > 1) return d.fieldMessages.join(' • ');
  return d?.message || d?.error || fallback;
};

export const money = (v) =>
  v === null || v === undefined ? '-' : `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatDate = (v) =>
  v ? new Date(v.length === 10 ? `${v}T00:00:00` : v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const formatDateTime = (v) =>
  v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

/** "2026-11" -> "November 2026" */
export const formatPeriod = (p) =>
  p ? new Date(`${p}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '-';

/** The month as "yyyy-mm", counted from today: 0 = this month, -1 = last month. */
export const monthValue = (offset = 0) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const TYPE_LABEL = { MERCHANT: 'Merchant', FRANCHISE: 'Franchise' };
export const NOTE_LABEL = { CREDIT: 'Credit note', DEBIT: 'Debit note' };

// GST state codes (the first two digits of a GSTIN).
export const STATES = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand',
  '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', 10: 'Bihar', 11: 'Sikkim',
  12: 'Arunachal Pradesh', 13: 'Nagaland', 14: 'Manipur', 15: 'Mizoram', 16: 'Tripura', 17: 'Meghalaya', 18: 'Assam',
  19: 'West Bengal', 20: 'Jharkhand', 21: 'Odisha', 22: 'Chhattisgarh', 23: 'Madhya Pradesh', 24: 'Gujarat',
  26: 'Dadra and Nagar Haveli and Daman and Diu', 27: 'Maharashtra', 29: 'Karnataka', 30: 'Goa', 31: 'Lakshadweep',
  32: 'Kerala', 33: 'Tamil Nadu', 34: 'Puducherry', 35: 'Andaman and Nicobar Islands', 36: 'Telangana',
  37: 'Andhra Pradesh', 38: 'Ladakh',
};

export const placeOfSupply = (code) => (code ? `${STATES[code] || 'State'} (${code})` : '-');
