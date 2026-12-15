import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Building2, Clock, CreditCard, Edit3, Headphones, KeyRound, Lock, MoreVertical, Plus, RefreshCw, Search, ShieldCheck, TrendingUp, UserCheck, UserX, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import { EmployeeEditModal, EmployeePermissionsModal, EmployeeStatusModal, ShiftOverrideModal } from './EmployeeModals';
import { Btn, card, NoAccess, PageHeader, Pill, SelectInput, td, th } from './ui';
import { canManageEmployees, departmentStyle, employeeApi, errorMessage, formatDate, STATUS_STYLE, statusLabel } from './employeeApi';

const PAGE_SIZE = 10;
const DEPARTMENT_ICON = { OPS: Headphones, ACCOUNTS: CreditCard, KYC: ShieldCheck, SALES: TrendingUp };

/** One row's actions menu. */
const RowMenu = ({ employee, onPick }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const item = (key, icon, label, opts = {}) => (
    <button
      key={key}
      type="button"
      disabled={opts.disabled}
      onClick={() => { setOpen(false); onPick(key); }}
      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50 disabled:opacity-40 ${opts.danger ? 'text-rose-600' : 'text-slate-700'}`}
    >
      {icon} {label}
    </button>
  );
  return (
    <div className="relative inline-block" ref={ref}>
      <button type="button" aria-label="Actions" onClick={() => setOpen((o) => !o)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100">
        <MoreVertical size={18} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-60 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          {item('edit', <Edit3 size={15} />, 'Edit details')}
          {item('permissions', <Lock size={15} />, 'Permissions')}
          {item('override', <Clock size={15} />, 'Allow sign-in outside shift')}
          {item('reset', <KeyRound size={15} />, 'Reset password', { disabled: employee.status !== 'ACTIVE' })}
          <div className="border-t border-slate-100" />
          {item('status', employee.status === 'ACTIVE' ? <UserX size={15} /> : <UserCheck size={15} />,
            employee.status === 'ACTIVE' ? 'Deactivate / suspend' : 'Change status', { danger: employee.status === 'ACTIVE' })}
        </div>
      )}
    </div>
  );
};

/** Employee Management > Employees List. */
const EmployeesList = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(null);
  const allowed = canManageEmployees();

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const loadSummary = useCallback(() => {
    employeeApi.summary().then(setSummary).catch((e) => toast.error(errorMessage(e, 'Could not load the summary')));
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const result = await employeeApi.list({ page, size: PAGE_SIZE, search: query, departmentId, status, shiftId });
      setRows(result.content);
      setTotal(result.totalElements);
      setPages(result.totalPages);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the employees'));
    } finally {
      setLoading(false);
    }
  }, [page, query, departmentId, status, shiftId]);

  useEffect(() => { if (allowed) loadRows(); }, [allowed, loadRows]);
  useEffect(() => {
    if (!allowed) return;
    loadSummary();
    employeeApi.departments('EMPLOYEE').then(setDepartments).catch(() => setDepartments([]));
    employeeApi.shifts().then(setShifts).catch(() => setShifts([]));
  }, [allowed, loadSummary]);

  if (!allowed) return <NoAccess text="You need the Employee Management permission to see this page." />;

  const refreshAll = () => { loadSummary(); loadRows(); };
  const closeAndRefresh = () => { setModal(null); refreshAll(); };

  const resetPassword = async (e) => {
    if (!window.confirm(`Reset the password of ${e.name}? A new temporary password is emailed to ${e.email}.`)) return;
    try {
      const result = await employeeApi.resetPassword(e.id);
      toast.success(result.emailRequested ? `A new temporary password was emailed to ${e.email}` : 'Password reset');
      result.warnings.forEach((w) => toast.warning(w, { autoClose: 8000 }));
    } catch (err) {
      toast.error(errorMessage(err, 'Could not reset the password'));
    }
  };

  const onPick = (employee) => (key) => (key === 'reset' ? resetPassword(employee) : setModal({ kind: key, employee }));
  const filtered = !!(query || departmentId || status || shiftId);

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Users} title="Employee Management" subtitle="Staff directory with their department, shift and access.">
        <Btn onClick={refreshAll} loading={loading}><RefreshCw size={16} /> Refresh</Btn>
        <Btn variant="primary" onClick={() => navigate('/dashboard/employees/add')}><Plus size={16} /> Add Employee</Btn>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(summary?.departments || []).map((d) => {
          const Icon = DEPARTMENT_ICON[d.code] || Building2;
          const on = departmentId === String(d.departmentId);
          return (
            <button key={d.departmentId} type="button" onClick={() => { setDepartmentId(on ? '' : String(d.departmentId)); setPage(0); }}
              className={`${card} p-4 text-left transition hover:border-teal-300 ${on ? 'ring-2 ring-teal-400' : ''}`}>
              <div className="flex items-start justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-600"><Icon size={20} /></span>
                <Pill text={d.name.toUpperCase()} className={departmentStyle(d.code)} />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{d.count}</div>
              <div className="text-sm font-medium text-slate-700">{d.name} Dept</div>
              <div className="text-xs text-slate-400">{d.description || ' '}</div>
            </button>
          );
        })}
      </div>
      {summary && (
        <div className="-mt-1 text-xs text-slate-500">
          {summary.total} employees · {summary.active} active · {summary.inactive} inactive · {summary.suspended} suspended
        </div>
      )}

      <div className={card}>
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[260px] flex-1">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-teal-400" value={search}
              placeholder="Search by name, employee code, email or mobile…" onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="w-48"><SelectInput placeholder="All departments" value={departmentId} options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
            onChange={(e) => { setDepartmentId(e.target.value); setPage(0); }} /></div>
          <div className="w-40"><SelectInput placeholder="All shifts" value={shiftId} options={shifts.map((s) => ({ value: String(s.id), label: s.name }))}
            onChange={(e) => { setShiftId(e.target.value); setPage(0); }} /></div>
          <div className="w-40"><SelectInput placeholder="All statuses" value={status} options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }, { value: 'SUSPENDED', label: 'Suspended' }]}
            onChange={(e) => { setStatus(e.target.value); setPage(0); }} /></div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={th}>Employee code</th><th className={th}>Employee name &amp; contact</th><th className={th}>Department</th>
                <th className={th}>Designation</th><th className={th}>Shift</th><th className={th}>Joining date</th>
                <th className={th}>Status</th><th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">
                  {loading ? 'Loading…' : filtered ? 'No employee matches these filters.' : 'No employees yet. Click “Add Employee” to onboard the first one.'}
                </td></tr>
              )}
              {rows.map((e) => (
                <tr key={e.id} className={`hover:bg-slate-50/60 ${e.status === 'ACTIVE' ? '' : 'opacity-70'}`}>
                  <td className={td}><div className="font-mono text-xs font-semibold text-sky-700">{e.employeeCode}</div><div className="text-[10px] uppercase text-slate-400">Role: Employee</div></td>
                  <td className={td}><div className="font-semibold text-slate-900">{e.name}</div><div className="text-xs text-slate-400">{e.email}{e.mobileNumber ? ` · ${e.mobileNumber}` : ''}</div></td>
                  <td className={td}><Pill text={e.departmentName} className={departmentStyle(e.departmentCode)} /></td>
                  <td className={td}>{e.designation || '-'}</td>
                  <td className={`${td} text-xs`}>{e.shiftLabel}</td>
                  <td className={`${td} text-xs`}>{formatDate(e.joiningDate)}</td>
                  <td className={td}><Pill text={statusLabel(e.status)} className={STATUS_STYLE[e.status]} /></td>
                  <td className={`${td} text-right`}><RowMenu employee={e} onPick={onPick(e)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <div className="text-xs text-slate-500">
            {total === 0 ? 'No records' : `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} of ${total} records`}
          </div>
          {pages > 1 && (
            <div className="flex gap-2">
              <Btn onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>Previous</Btn>
              <span className="self-center text-xs text-slate-500">Page {page + 1} of {pages}</span>
              <Btn onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1}>Next</Btn>
            </div>
          )}
        </div>
      </div>

      {modal?.kind === 'edit' && <EmployeeEditModal employee={modal.employee} departments={departments} shifts={shifts} onClose={() => setModal(null)} onSaved={closeAndRefresh} />}
      {modal?.kind === 'permissions' && <EmployeePermissionsModal employee={modal.employee} onClose={() => setModal(null)} onSaved={closeAndRefresh} />}
      {modal?.kind === 'override' && <ShiftOverrideModal employee={modal.employee} onClose={() => setModal(null)} />}
      {modal?.kind === 'status' && <EmployeeStatusModal employee={modal.employee} onClose={() => setModal(null)} onSaved={closeAndRefresh} />}
    </div>
  );
};

export default EmployeesList;
