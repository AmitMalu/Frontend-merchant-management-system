import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Edit3, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import { Btn, card, Modal, NoAccess, PageHeader, Pill, Switch, td, TextInput, th } from './ui';
import { employeeApi, errorMessage, isSuperAdmin } from './employeeApi';

const hhmm = (t) => (t ? t.slice(0, 5) : '');

const ShiftModal = ({ shift, onClose, onSaved }) => {
  const [code, setCode] = useState(shift?.code || '');
  const [name, setName] = useState(shift?.name || '');
  const [alwaysOpen, setAlwaysOpen] = useState(shift?.alwaysOpen || false);
  const [start, setStart] = useState(hhmm(shift?.startTime) || '09:00');
  const [end, setEnd] = useState(hhmm(shift?.endTime) || '18:00');
  const [active, setActive] = useState(shift?.active ?? true);
  const [busy, setBusy] = useState(false);
  const overnight = !alwaysOpen && start && end && end < start;

  const save = async () => {
    setBusy(true);
    try {
      const body = { name: name.trim(), alwaysOpen, startTime: alwaysOpen ? null : start || null, endTime: alwaysOpen ? null : end || null, active };
      if (shift) {
        await employeeApi.updateShift(shift.id, { ...body, code: shift.code });
        toast.success('Shift saved');
      } else {
        await employeeApi.createShift({ ...body, code: code.trim().toUpperCase() });
        toast.success('Shift added');
      }
      onSaved();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save the shift'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={shift ? `Edit shift · ${shift.code}` : 'Add shift'} size="md" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextInput label="Code" required disabled={!!shift} maxLength={20} placeholder="e.g. MORNING" value={code}
            hint={shift ? 'The code cannot be changed' : undefined} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <TextInput label="Name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <Switch label="24x7 (no time limit)" checked={alwaysOpen} onChange={setAlwaysOpen} />
        {!alwaysOpen && (
          <div className="grid grid-cols-2 gap-3">
            <TextInput label="Start time" required type="time" value={start} onChange={(e) => setStart(e.target.value)} />
            <TextInput label="End time" required type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        )}
        {overnight && <div className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900">This shift runs overnight: it ends the next morning.</div>}
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Employees can sign in from 15 minutes before the start until 15 minutes after the end. Changes apply to everyone on this shift within a minute.
        </div>
        <Switch label="Active" checked={active} onChange={setActive} />
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose} disabled={busy}>Cancel</Btn>
          <Btn variant="primary" onClick={save} loading={busy}>Save</Btn>
        </div>
      </div>
    </Modal>
  );
};

/** Employee Management > Shifts (SuperAdmin only). */
const Shifts = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const allowed = isSuperAdmin();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await employeeApi.shifts(true));
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the shifts'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (allowed) load(); }, [allowed, load]);

  if (!allowed) return <NoAccess text="Only the SuperAdmin can manage shifts." />;

  return (
    <div className="flex flex-col gap-4 p-2 pb-8">
      <PageHeader icon={Clock} title="Shifts" subtitle="Employees can only sign in during their shift (times are India time).">
        <Btn variant="primary" onClick={() => setEditing('new')}><Plus size={16} /> Add shift</Btn>
      </PageHeader>

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[700px]">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr><th className={th}>Shift</th><th className={th}>Timing</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-400">{loading ? 'Loading…' : 'No shifts yet.'}</td></tr>}
            {rows.map((s) => (
              <tr key={s.id} className={`hover:bg-slate-50/60 ${s.active ? '' : 'opacity-60'}`}>
                <td className={td}><div className="font-semibold text-slate-900">{s.name}</div><div className="font-mono text-[11px] text-slate-400">{s.code}</div></td>
                <td className={td}>
                  {s.alwaysOpen ? '24x7' : `${hhmm(s.startTime)} – ${hhmm(s.endTime)}`}
                  {!s.alwaysOpen && s.startTime && s.endTime && s.endTime < s.startTime && <span className="ml-2 text-xs text-sky-700">overnight</span>}
                </td>
                <td className={td}><Pill text={s.active ? 'Active' : 'Off'} className={s.active ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'} /></td>
                <td className={`${td} text-right`}><Btn variant="subtle" onClick={() => setEditing(s)}><Edit3 size={15} /> Edit</Btn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <ShiftModal shift={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
};

export default Shifts;
