import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Check, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { toast } from 'react-toastify';
import PermissionPicker from './PermissionPicker';
import { Btn, card, ChipGroup, NoAccess, PageHeader, SelectInput, TextInput } from './ui';
import { canManageEmployees, employeeApi, errorMessage, todayIso, WEEK_DAYS } from './employeeApi';

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

/** Employee Management > Add Employee: creates the login and the employee profile in one step. */
const EmployeeForm = () => {
  const navigate = useNavigate();
  const allowed = canManageEmployees();

  const [departments, setDepartments] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '', email: '', mobileNumber: '', departmentId: '', shiftId: '', joiningDate: todayIso(), designation: '', weeklyOff: ['SUNDAY'],
  });
  const [permissions, setPermissions] = useState([]);
  const [showPermissions, setShowPermissions] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!allowed) return;
    Promise.all([employeeApi.departments('EMPLOYEE'), employeeApi.shifts()])
      .then(([d, s]) => {
        setDepartments(d);
        setShifts(s);
        const morning = s.find((x) => x.code === 'MORNING') || s[0];
        if (morning) set('shiftId', String(morning.id));
      })
      .catch((e) => toast.error(errorMessage(e, 'Could not load the form')))
      .finally(() => setLoading(false));
  }, [allowed]);

  const department = useMemo(() => departments.find((d) => String(d.id) === form.departmentId) || null, [departments, form.departmentId]);
  const preset = useMemo(() => department?.defaultPermissions || [], [department]);

  if (!allowed) return <NoAccess text="You need the Employee Management permission to add employees." />;

  const chooseDepartment = (id) => {
    set('departmentId', id);
    const d = departments.find((x) => String(x.id) === id);
    setPermissions(d?.defaultPermissions || []); // the new department's preset replaces the ticks
  };

  const validate = () => {
    const e = {};
    if (!/^\p{L}[\p{L} .'-]{1,99}$/u.test(form.name.trim())) e.name = 'Enter the full name (letters only, at least 2 characters).';
    if (!EMAIL.test(form.email.trim())) e.email = 'Enter a valid official email address.';
    if (form.mobileNumber && !/^\d{10}$/.test(form.mobileNumber)) e.mobileNumber = 'Mobile number must be 10 digits.';
    if (!form.departmentId) e.departmentId = 'Select a department.';
    if (!form.shiftId) e.shiftId = 'Select a shift.';
    if (!form.joiningDate) e.joiningDate = 'Select the joining date.';
    return e;
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { toast.error('Please correct the highlighted fields.'); return; }
    setBusy(true);
    try {
      const result = await employeeApi.create({
        name: form.name.trim(),
        email: form.email.trim(),
        mobileNumber: form.mobileNumber || null,
        departmentId: Number(form.departmentId),
        joiningDate: form.joiningDate,
        shiftId: Number(form.shiftId),
        designation: form.designation.trim() || null,
        weeklyOff: form.weeklyOff,
        extraPermissions: permissions.filter((n) => !preset.includes(n)),
        removedPermissions: preset.filter((n) => !permissions.includes(n)),
      });
      setCreated(result);
      toast.success('Employee created');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not create the employee'));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setCreated(null);
    setForm((f) => ({ ...f, name: '', email: '', mobileNumber: '', departmentId: '', designation: '', weeklyOff: ['SUNDAY'], joiningDate: todayIso() }));
    setPermissions([]);
    setErrors({});
  };

  const header = (
    <PageHeader icon={UserPlus} title="Onboard New Employee" subtitle="Create the employee account and assign its department in one step.">
      <span className="self-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Employee code generated automatically</span>
    </PageHeader>
  );

  if (created) {
    const e = created.employee;
    return (
      <div className="flex flex-col gap-4 p-2 pb-8">
        {header}
        <div className={`${card} p-6`}>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check size={22} /></span>
            <div>
              <div className="text-lg font-semibold text-slate-900">{e.name} was added</div>
              <div className="text-sm text-slate-500">Employee code <span className="font-mono font-semibold text-slate-800">{e.employeeCode}</span> · {e.departmentName} · {e.shiftLabel}</div>
            </div>
          </div>
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            <li className={created.emailRequested ? 'text-emerald-700' : 'text-rose-700'}>
              {created.emailRequested ? `The temporary password was emailed to ${e.email}.` : 'The email with the temporary password could not be sent. Use “Reset password” on the employee list to try again.'}
            </li>
            {created.warnings.filter((w) => !w.startsWith('The email')).map((w) => <li key={w} className="text-amber-700">{w}</li>)}
          </ul>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            The password is not shown here for safety. The employee must choose a new password the first time they sign in, and can only sign in during their shift.
          </p>
          <div className="mt-5 flex gap-3">
            <Btn variant="primary" onClick={() => navigate('/dashboard/employees')}>Go to employee list</Btn>
            <Btn onClick={reset}>Add another employee</Btn>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      {header}

      <div className={`${card} p-5`}>
        <div className="mb-4">
          <div className="text-base font-semibold text-slate-900">Employee details</div>
          <div className="text-sm text-slate-500">Enter the identity, department and work-schedule information.</div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <TextInput label="Full name" required maxLength={100} placeholder="e.g. Rajesh Kumar" value={form.name} error={errors.name} onChange={(e) => set('name', e.target.value)} />
          <TextInput label="Official email ID (login)" required maxLength={150} placeholder="rajesh@company.in" value={form.email} error={errors.email} onChange={(e) => set('email', e.target.value)} />
          <TextInput label="Mobile number" maxLength={10} inputMode="numeric" placeholder="9876543210" value={form.mobileNumber} error={errors.mobileNumber}
            onChange={(e) => set('mobileNumber', e.target.value.replace(/\D/g, ''))} />
          <SelectInput label="Department" required placeholder="Select department" value={form.departmentId} error={errors.departmentId} disabled={loading}
            options={departments.map((d) => ({ value: String(d.id), label: d.name }))} onChange={(e) => chooseDepartment(e.target.value)} />
          <TextInput label="Joining date" required type="date" value={form.joiningDate} error={errors.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} />
          <SelectInput label="Assigned shift" required value={form.shiftId} error={errors.shiftId} disabled={loading}
            options={shifts.map((s) => ({ value: String(s.id), label: s.label }))} onChange={(e) => set('shiftId', e.target.value)} />
          <TextInput label="Designation" maxLength={100} placeholder="e.g. Support Executive" value={form.designation} onChange={(e) => set('designation', e.target.value)} />
          <div className="md:col-span-2">
            <ChipGroup label="Weekly off" hint="Login is blocked on these days" options={WEEK_DAYS} value={form.weeklyOff} onChange={(v) => set('weeklyOff', v)} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex gap-3 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
            <ShieldCheck size={20} className="mt-0.5 shrink-0" />
            <div><div className="font-semibold">Department controls access</div>The permissions start from the selected department. You can adjust them below for this employee only.</div>
          </div>
          <div className="flex gap-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <KeyRound size={20} className="mt-0.5 shrink-0" />
            <div><div className="font-semibold">Temporary password</div>A random password is generated and emailed. It must be changed on the first login.</div>
          </div>
        </div>
      </div>

      <div className={`${card} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-base font-semibold text-slate-900">Permissions</div>
            <div className="text-sm text-slate-500">
              {department ? `Starting from the ${department.name} department. Anything you change is marked added or removed.` : 'Select a department first; its permissions are ticked for you.'}
            </div>
          </div>
          <Btn onClick={() => setShowPermissions((v) => !v)} disabled={!department}>{showPermissions ? 'Hide permissions' : 'Adjust permissions'}</Btn>
        </div>
        {department && !showPermissions && (
          <div className="mt-3 text-sm text-slate-600">
            {permissions.length} {permissions.length === 1 ? 'permission' : 'permissions'} selected
            {permissions.length !== preset.length || permissions.some((p) => !preset.includes(p)) ? ' (changed from the department)' : ' (as the department)'}.
          </div>
        )}
        {department && showPermissions && <div className="mt-4"><PermissionPicker value={permissions} onChange={setPermissions} presetNames={preset} /></div>}
      </div>

      <div className="flex justify-end gap-3">
        <Btn onClick={() => navigate('/dashboard/employees')} disabled={busy}>Cancel</Btn>
        <Btn variant="primary" onClick={submit} loading={busy}><UserPlus size={16} /> Create employee</Btn>
      </div>
    </div>
  );
};

export default EmployeeForm;
