import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import PermissionPicker from './PermissionPicker';
import { Btn, ChipGroup, Modal, SelectInput, TextArea, TextInput } from './ui';
import { dayLabel, employeeApi, errorMessage, formatDate, statusLabel, todayIso, WEEK_DAYS } from './employeeApi';

const Row = ({ label, value }) => (
  <div className="flex justify-between gap-4 py-1 text-sm">
    <span className="text-slate-500">{label}</span>
    <span className="text-right font-medium text-slate-800">{value}</span>
  </div>
);

// ---------------------------------------------------------------------------------------------- edit

/** Edit the employee's details. The login email can be changed; the employee code cannot. */
export const EmployeeEditModal = ({ employee, departments, shifts, onClose, onSaved }) => {
  const [form, setForm] = useState({
    name: employee.name,
    email: employee.email,
    mobileNumber: employee.mobileNumber || '',
    designation: employee.designation || '',
    joiningDate: employee.joiningDate,
    departmentId: String(employee.departmentId),
    shiftId: String(employee.shiftId),
    weeklyOff: employee.weeklyOff,
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const departmentChanged = form.departmentId !== String(employee.departmentId);

  const save = async () => {
    setBusy(true);
    try {
      const result = await employeeApi.update(employee.id, {
        name: form.name.trim(),
        email: form.email.trim(),
        mobileNumber: form.mobileNumber.trim(),
        designation: form.designation.trim(),
        joiningDate: form.joiningDate,
        departmentId: Number(form.departmentId),
        shiftId: Number(form.shiftId),
        weeklyOff: form.weeklyOff,
      });
      toast.success('Employee saved');
      result.warnings.forEach((w) => toast.info(w, { autoClose: 8000 }));
      onSaved();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save the employee'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Edit employee · ${employee.employeeCode}`} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <Row label="Status" value={statusLabel(employee.status)} />
          <Row label="Password" value={employee.mustChangePassword ? 'Temporary (not changed yet)' : 'Chosen by the employee'} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextInput label="Full name" required maxLength={100} value={form.name} onChange={(e) => set('name', e.target.value)} />
          <TextInput label="Login email" required maxLength={150} value={form.email} onChange={(e) => set('email', e.target.value)} />
          <SelectInput label="Department" value={form.departmentId} options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
            onChange={(e) => set('departmentId', e.target.value)} />
          <SelectInput label="Assigned shift" value={form.shiftId} options={shifts.map((s) => ({ value: String(s.id), label: s.label }))}
            onChange={(e) => set('shiftId', e.target.value)} />
          <TextInput label="Designation" maxLength={100} value={form.designation} onChange={(e) => set('designation', e.target.value)} />
          <TextInput label="Mobile number" maxLength={10} value={form.mobileNumber} inputMode="numeric"
            onChange={(e) => set('mobileNumber', e.target.value.replace(/\D/g, ''))} />
          <TextInput label="Joining date" type="date" value={form.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} />
        </div>
        <ChipGroup label="Weekly off" hint="Login is blocked on these days" options={WEEK_DAYS} value={form.weeklyOff} onChange={(v) => set('weeklyOff', v)} />
        {departmentChanged && (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Changing the department applies the new department&apos;s permissions. Permissions you added or removed for this employee are kept.
          </div>
        )}
        <div className="mt-1 flex justify-end gap-2">
          <Btn onClick={onClose} disabled={busy}>Cancel</Btn>
          <Btn variant="primary" onClick={save} loading={busy}>Save</Btn>
        </div>
      </div>
    </Modal>
  );
};

// ---------------------------------------------------------------------------------------------- permissions

/** Tick or untick permissions for one employee. The department preset is the starting point. */
export const EmployeePermissionsModal = ({ employee, onClose, onSaved }) => {
  const preset = useMemo(() => employee.presetPermissions, [employee]);
  const [selected, setSelected] = useState(employee.permissions);
  const [busy, setBusy] = useState(false);

  const extra = selected.filter((n) => !preset.includes(n));
  const removed = preset.filter((n) => !selected.includes(n));

  const save = async () => {
    setBusy(true);
    try {
      await employeeApi.updatePermissions(employee.id, extra, removed);
      toast.success('Permissions saved');
      onSaved();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save the permissions'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Permissions · ${employee.name}`} size="xl" onClose={onClose}>
      <div className="mb-3 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900">
        Starting from the <b>{employee.departmentName}</b> department. {extra.length} added, {removed.length} removed.
        The employee sees the change the next time they sign in.
      </div>
      <PermissionPicker value={selected} onChange={setSelected} presetNames={preset} />
      <div className="mt-4 flex justify-between gap-2">
        <Btn onClick={() => setSelected(preset)} disabled={busy}>Reset to department</Btn>
        <div className="flex gap-2">
          <Btn onClick={onClose} disabled={busy}>Cancel</Btn>
          <Btn variant="primary" onClick={save} loading={busy}>Save</Btn>
        </div>
      </div>
    </Modal>
  );
};

// ---------------------------------------------------------------------------------------------- shift override

/** Allow an employee to sign in outside the shift (or on a weekly off) for one day. */
export const ShiftOverrideModal = ({ employee, onClose }) => {
  const [date, setDate] = useState(todayIso());
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);

  const load = () => employeeApi.shiftOverrides(employee.id).then(setHistory).catch(() => setHistory([]));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    setBusy(true);
    try {
      await employeeApi.addShiftOverride(employee.id, { date, allowedFrom: from || null, allowedTo: to || null, reason: reason.trim() || null });
      toast.success('Allowed for that day');
      setReason('');
      setFrom('');
      setTo('');
      load();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not add the permission'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Allow sign-in outside shift · ${employee.name}`} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <Row label="Shift" value={employee.shiftLabel} />
          <Row label="Weekly off" value={employee.weeklyOff.length ? employee.weeklyOff.map(dayLabel).join(', ') : 'None'} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <TextInput label="Date" required type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
          <TextInput label="From (optional)" type="time" value={from} onChange={(e) => setFrom(e.target.value)} />
          <TextInput label="To (optional)" type="time" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="-mt-1 text-xs text-slate-500">Leave the times empty to allow the whole day. Allowed up to 30 days ahead.</div>
        <TextArea label="Reason" maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex justify-end">
          <Btn variant="primary" onClick={save} loading={busy}>Allow</Btn>
        </div>

        <div className="mt-2 text-sm font-semibold text-slate-800">Recent permissions</div>
        {history.length === 0 ? (
          <div className="text-sm text-slate-400">None yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {history.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <span className="font-medium text-slate-800">
                  {formatDate(h.date)} · {h.allowedFrom || h.allowedTo ? `${(h.allowedFrom || '00:00').slice(0, 5)} – ${(h.allowedTo || '23:59').slice(0, 5)}` : 'whole day'}
                </span>
                <span className="text-xs text-slate-500">{h.reason ? `${h.reason} · ` : ''}by {h.grantedBy || '-'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

// ---------------------------------------------------------------------------------------------- status

const STATUS_HELP = {
  ACTIVE: 'The employee can sign in again (during their shift).',
  INACTIVE: 'The employee has left. They are signed out within a minute and cannot sign in.',
  SUSPENDED: 'A temporary block. They are signed out within a minute and cannot sign in until reactivated.',
};

/** Activate, deactivate or suspend an employee. */
export const EmployeeStatusModal = ({ employee, onClose, onSaved }) => {
  const options = ['ACTIVE', 'INACTIVE', 'SUSPENDED'].filter((s) => s !== employee.status);
  const [status, setStatus] = useState(options[0]);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await employeeApi.changeStatus(employee.id, status, reason.trim() || null);
      toast.success(`${employee.name} is now ${statusLabel(status).toLowerCase()}`);
      onSaved();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not change the status'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Change status · ${employee.name}`} size="md" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <SelectInput label="New status" value={status} options={options.map((s) => ({ value: s, label: statusLabel(s) }))} onChange={(e) => setStatus(e.target.value)} />
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{STATUS_HELP[status]}</div>
        <TextArea label="Reason (optional)" maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose} disabled={busy}>Cancel</Btn>
          <Btn variant={status === 'ACTIVE' ? 'primary' : 'danger'} onClick={save} loading={busy}>
            {status === 'ACTIVE' ? 'Activate' : status === 'INACTIVE' ? 'Deactivate' : 'Suspend'}
          </Btn>
        </div>
      </div>
    </Modal>
  );
};
