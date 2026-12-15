import api from '../../constants/API/axiosInstance';
import { flattenPermissions } from '../layout/permissionHelper';

// Employee Management API (backend: /admin/employees, /admin/departments, /admin/shifts).
const EMPLOYEES = '/admin/employees';
const DEPARTMENTS = '/admin/departments';
const SHIFTS = '/admin/shifts';

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));
const data = (p) => p.then((r) => r.data);

export const employeeApi = {
  summary: () => data(api.get(`${EMPLOYEES}/summary`)),
  permissionTree: () => data(api.get(`${EMPLOYEES}/permission-tree`)),
  list: (params) => data(api.get(EMPLOYEES, { params: clean(params) })),
  create: (body) => data(api.post(EMPLOYEES, body)),
  update: (id, body) => data(api.put(`${EMPLOYEES}/${id}`, body)),
  changeStatus: (id, status, reason) => data(api.patch(`${EMPLOYEES}/${id}/status`, { status, reason })),
  resetPassword: (id) => data(api.post(`${EMPLOYEES}/${id}/reset-password`)),
  updatePermissions: (id, extraPermissions, removedPermissions) =>
    data(api.put(`${EMPLOYEES}/${id}/permissions`, { extraPermissions, removedPermissions })),
  shiftOverrides: (id) => data(api.get(`${EMPLOYEES}/${id}/shift-overrides`)),
  addShiftOverride: (id, body) => data(api.post(`${EMPLOYEES}/${id}/shift-overrides`, body)),

  departments: (scope, includeInactive = false) =>
    data(api.get(DEPARTMENTS, { params: clean({ scope, includeInactive: includeInactive || undefined }) })),
  createDepartment: (body) => data(api.post(DEPARTMENTS, body)),
  updateDepartment: (id, body) => data(api.put(`${DEPARTMENTS}/${id}`, body)),

  shifts: (includeInactive = false) => data(api.get(SHIFTS, { params: clean({ includeInactive: includeInactive || undefined }) })),
  createShift: (body) => data(api.post(SHIFTS, body)),
  updateShift: (id, body) => data(api.put(`${SHIFTS}/${id}`, body)),
};

// ------------------------------------------------------------------------------------------ who may see what

export const isSuperAdmin = () => (localStorage.getItem('userType') || '').toLowerCase() === 'super_admin';

/** UI hint only: the server checks the permission again on every call. */
export const canManageEmployees = () => {
  if (isSuperAdmin()) return true;
  if ((localStorage.getItem('userType') || '').toLowerCase() !== 'admin') return false;
  try {
    const stored = JSON.parse(localStorage.getItem('permissions') || '[]');
    return flattenPermissions(stored).has('Employee Management');
  } catch {
    return false;
  }
};

// ------------------------------------------------------------------------------------------ helpers

/** The server's message: a single message, or the list of field messages of a validation error. */
export const errorMessage = (err, fallback) => {
  const d = err?.response?.data;
  if (d?.messages?.length) return d.messages.join(' • ');
  return d?.message || d?.error || fallback;
};

export const formatDate = (v) =>
  v ? new Date(v.length === 10 ? `${v}T00:00:00` : v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
};

export const WEEK_DAYS = [
  { value: 'MONDAY', label: 'Mon' }, { value: 'TUESDAY', label: 'Tue' }, { value: 'WEDNESDAY', label: 'Wed' },
  { value: 'THURSDAY', label: 'Thu' }, { value: 'FRIDAY', label: 'Fri' }, { value: 'SATURDAY', label: 'Sat' },
  { value: 'SUNDAY', label: 'Sun' },
];
export const dayLabel = (d) => ({ MONDAY: 'Monday', TUESDAY: 'Tuesday', WEDNESDAY: 'Wednesday', THURSDAY: 'Thursday', FRIDAY: 'Friday', SATURDAY: 'Saturday', SUNDAY: 'Sunday' }[d] || d);

export const SCOPE_OPTIONS = [
  { value: 'EMPLOYEE', label: 'Employees' },
  { value: 'CHARGEBACK', label: 'Chargebacks' },
  { value: 'INVOICE', label: 'Invoices' },
];

export const STATUS_STYLE = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  INACTIVE: 'bg-slate-100 text-slate-600 ring-slate-200',
  SUSPENDED: 'bg-amber-50 text-amber-700 ring-amber-200',
};
export const statusLabel = (s) => s[0] + s.slice(1).toLowerCase();

const DEPARTMENT_STYLE = {
  OPS: 'bg-sky-50 text-sky-700 ring-sky-200',
  ACCOUNTS: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  KYC: 'bg-violet-50 text-violet-700 ring-violet-200',
  SALES: 'bg-amber-50 text-amber-700 ring-amber-200',
};
export const departmentStyle = (code) => DEPARTMENT_STYLE[code] || 'bg-slate-50 text-slate-700 ring-slate-200';
