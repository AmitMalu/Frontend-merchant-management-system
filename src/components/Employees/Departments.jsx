import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Edit3, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import PermissionPicker from './PermissionPicker';
import { Btn, card, Checkbox, Modal, NoAccess, PageHeader, Pill, Switch, td, TextInput, th } from './ui';
import { departmentStyle, employeeApi, errorMessage, isSuperAdmin, SCOPE_OPTIONS } from './employeeApi';

const DepartmentModal = ({ department, onClose, onSaved }) => {
  const [code, setCode] = useState(department?.code || '');
  const [name, setName] = useState(department?.name || '');
  const [description, setDescription] = useState(department?.description || '');
  const [scopes, setScopes] = useState(department?.scopes || ['EMPLOYEE']);
  const [active, setActive] = useState(department?.active ?? true);
  const [permissions, setPermissions] = useState(department?.defaultPermissions || []);
  const [applyToEmployees, setApplyToEmployees] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggleScope = (s, on) => setScopes((cur) => (on ? [...new Set([...cur, s])] : cur.filter((x) => x !== s)));

  const save = async () => {
    setBusy(true);
    try {
      const body = { name: name.trim(), description: description.trim() || null, defaultPermissions: permissions, scopes, active };
      if (department) {
        await employeeApi.updateDepartment(department.id, { ...body, code: department.code, applyToEmployees });
        toast.success('Department saved');
      } else {
        await employeeApi.createDepartment({ ...body, code: code.trim().toUpperCase() });
        toast.success('Department added');
      }
      onSaved();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save the department'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={department ? `Edit department · ${department.code}` : 'Add department'} size="xl" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextInput label="Code" required disabled={!!department} maxLength={20} placeholder="e.g. RISK" value={code}
            hint={department ? 'The code cannot be changed' : 'Capital letters, digits or underscore'} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <TextInput label="Name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <TextInput label="Short description" maxLength={255} value={description} onChange={(e) => setDescription(e.target.value)} />
        <div>
          <div className="mb-1 text-sm font-medium text-slate-800">Where this department appears in a dropdown</div>
          <div className="flex flex-wrap gap-5">
            {SCOPE_OPTIONS.map((o) => <Checkbox key={o.value} label={o.label} checked={scopes.includes(o.value)} onChange={(on) => toggleScope(o.value, on)} />)}
          </div>
        </div>
        <Switch label="Active" checked={active} onChange={setActive} />
        <div>
          <div className="mb-1 text-sm font-medium text-slate-800">Permissions employees of this department start with</div>
          <PermissionPicker value={permissions} onChange={setPermissions} />
        </div>
        {department && (
          <Checkbox checked={applyToEmployees} onChange={setApplyToEmployees}
            label="Also apply these permissions to the employees already in this department (their own added or removed permissions are kept)" />
        )}
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose} disabled={busy}>Cancel</Btn>
          <Btn variant="primary" onClick={save} loading={busy}>Save</Btn>
        </div>
      </div>
    </Modal>
  );
};

/** Employee Management > Departments (SuperAdmin only). */
const Departments = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null); // null | 'new' | department
  const allowed = isSuperAdmin();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await employeeApi.departments(undefined, true));
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the departments'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (allowed) load(); }, [allowed, load]);

  if (!allowed) return <NoAccess text="Only the SuperAdmin can manage departments." />;

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Building2} title="Departments" subtitle="Each department starts its employees with a set of permissions and appears only where it is tagged.">
        <Btn variant="primary" onClick={() => setEditing('new')}><Plus size={16} /> Add department</Btn>
      </PageHeader>

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[800px]">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr><th className={th}>Department</th><th className={th}>Used in</th><th className={th}>Permissions</th><th className={th}>Employees</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">{loading ? 'Loading…' : 'No departments yet.'}</td></tr>}
            {rows.map((d) => (
              <tr key={d.id} className={`hover:bg-slate-50/60 ${d.active ? '' : 'opacity-60'}`}>
                <td className={td}>
                  <div className="flex items-center gap-2"><Pill text={d.code} className={departmentStyle(d.code)} /><span className="font-semibold text-slate-900">{d.name}</span></div>
                  {d.description && <div className="text-xs text-slate-400">{d.description}</div>}
                </td>
                <td className={td}><div className="flex flex-wrap gap-1">{d.scopes.map((s) => <Pill key={s} text={SCOPE_OPTIONS.find((o) => o.value === s)?.label || s} className="bg-slate-50 text-slate-600 ring-slate-200" />)}</div></td>
                <td className={`${td} text-xs`}>{d.defaultPermissions.length} permissions</td>
                <td className={td}>{d.employeeCount}</td>
                <td className={td}><Pill text={d.active ? 'Active' : 'Off'} className={d.active ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'} /></td>
                <td className={`${td} text-right`}><Btn variant="subtle" onClick={() => setEditing(d)}><Edit3 size={15} /> Edit</Btn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <DepartmentModal department={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
};

export default Departments;
