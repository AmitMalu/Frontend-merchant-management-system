import api from '../../constants/API/axiosInstance';
import { flattenPermissions } from '../layout/permissionHelper';

// Chargeback API for the admin side (backend: /admin/chargebacks). The merchant side has its own screens later.
const BASE = '/admin/chargebacks';

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));
const data = (p) => p.then((r) => r.data);

/** The server expects a JSON part called "data" plus the files, as multipart/form-data. */
const multipart = (body, files = []) => {
  const form = new FormData();
  form.append('data', new Blob([JSON.stringify(body)], { type: 'application/json' }));
  files.forEach((f) => form.append('files', f));
  return form;
};
const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

export const chargebackApi = {
  summary: () => data(api.get(`${BASE}/summary`)),
  list: (params) => data(api.get(BASE, { params: clean(params) })),
  searchTransactions: (q) => data(api.get(`${BASE}/search-transactions`, { params: { q } })),
  get: (id) => data(api.get(`${BASE}/${id}`)),

  open: (body, files) => data(api.post(BASE, multipart(body, files), MULTIPART)),
  requestDetails: (id, message, files) => data(api.post(`${BASE}/${id}/request-details`, multipart({ message }, files), MULTIPART)),
  addNote: (id, message, visibleToMerchant, files) =>
    data(api.post(`${BASE}/${id}/notes`, multipart({ message, visibleToMerchant }, files), MULTIPART)),
  bankReply: (id, message, visibleToMerchant, files) =>
    data(api.post(`${BASE}/${id}/bank-reply`, multipart({ message, visibleToMerchant }, files), MULTIPART)),
  sendToBank: (id, body, files) => data(api.post(`${BASE}/${id}/send-to-bank`, multipart(body, files), MULTIPART)),
  update: (id, body) => data(api.put(`${BASE}/${id}`, body)),
  resolve: (id, outcome, message) => data(api.post(`${BASE}/${id}/resolve`, { outcome, message })),
  cancel: (id, reason) => data(api.post(`${BASE}/${id}/cancel`, { reason })),
  close: (id) => data(api.post(`${BASE}/${id}/close`)),

  /** Opens a proof file: the request carries the login, so it is fetched as a file and then saved. */
  download: async (caseId, attachment) => {
    const res = await api.get(`${BASE}/${caseId}/attachments/${attachment.id}`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = attachment.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
};

// ------------------------------------------------------------------------------------------ who may see what

const userType = () => (localStorage.getItem('userType') || '').toLowerCase();

/** UI hint only: the server checks the permission again on every call. */
export const canHandleChargebacks = () => {
  if (userType() === 'super_admin') return true;
  if (userType() !== 'admin') return false;
  try {
    return flattenPermissions(JSON.parse(localStorage.getItem('permissions') || '[]')).has('Chargeback Management');
  } catch {
    return false;
  }
};

// ------------------------------------------------------------------------------------------ helpers

/** The server's message: a single message, or the list of field messages of a validation error. */
export const errorMessage = (err, fallback) => {
  const d = err?.response?.data;
  if (d?.fieldMessages?.length > 1) return d.fieldMessages.join(' • ');
  return d?.message || d?.error || fallback;
};

/** A failed file download comes back as a blob, so its JSON message has to be read out of it. */
export const downloadErrorMessage = async (err, fallback) => {
  try {
    const blob = err?.response?.data;
    if (blob instanceof Blob) return JSON.parse(await blob.text()).message || fallback;
  } catch { /* fall through */ }
  return errorMessage(err, fallback);
};

export const money = (v) =>
  v === null || v === undefined ? '-' : `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatDate = (v) =>
  v ? new Date(v.length === 10 ? `${v}T00:00:00` : v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const formatDateTime = (v) =>
  v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
};

export const REASONS = [
  { value: 'FRAUDULENT_TRANSACTION', label: 'Fraudulent Transaction' },
  { value: 'SERVICE_NOT_RECEIVED', label: 'Service Not Received' },
  { value: 'DUPLICATE_CHARGE', label: 'Duplicate Charge' },
  { value: 'PROCESSING_ERROR', label: 'Processing Error' },
  { value: 'UNRECOGNIZED_CHARGE', label: 'Unrecognized Charge' },
  { value: 'OTHER', label: 'Other' },
];

export const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

export const STATUSES = [
  { value: 'RAISED', label: 'Raised' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'EVIDENCE_REQUIRED', label: 'Evidence Required' },
  { value: 'RESPONDED', label: 'Responded' },
  { value: 'WON', label: 'Won' },
  { value: 'LOST', label: 'Lost' },
  { value: 'CLOSED', label: 'Closed' },
];

export const STATUS_STYLE = {
  RAISED: 'bg-sky-50 text-sky-700 ring-sky-200',
  UNDER_REVIEW: 'bg-amber-50 text-amber-700 ring-amber-200',
  EVIDENCE_REQUIRED: 'bg-violet-50 text-violet-700 ring-violet-200',
  RESPONDED: 'bg-blue-50 text-blue-700 ring-blue-200',
  WON: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  LOST: 'bg-rose-50 text-rose-700 ring-rose-200',
  CLOSED: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export const PRIORITY_STYLE = {
  LOW: 'bg-slate-50 text-slate-600 ring-slate-200',
  MEDIUM: 'bg-sky-50 text-sky-700 ring-sky-200',
  HIGH: 'bg-amber-50 text-amber-700 ring-amber-200',
  CRITICAL: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export const priorityLabel = (p) => PRIORITIES.find((x) => x.value === p)?.label || p;

export const fileSize = (bytes) => (bytes <= 0 ? '0 KB' : bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// What the server accepts for proof files (it checks the file content too).
export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_FILE_TYPES = ['pdf', 'jpg', 'jpeg', 'png'];
