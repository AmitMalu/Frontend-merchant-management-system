import React, { useEffect, useMemo, useState } from 'react';
import { employeeApi, errorMessage } from './employeeApi';
import { Checkbox } from './ui';
import { toast } from 'react-toastify';

/** The selectable names of a node: its children when it has any, otherwise the node itself. */
const leavesOf = (node) => (node.children && node.children.length ? node.children.flatMap(leavesOf) : [node.name]);

/**
 * Tick the permissions (the names the admin sidebar checks). The tree comes from the server without the permissions an
 * employee can never get. Changes against the department preset are marked "added" / "removed".
 */
const PermissionPicker = ({ value, onChange, presetNames = [], disabled = false }) => {
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    employeeApi
      .permissionTree()
      .then(setTree)
      .catch((e) => toast.error(errorMessage(e, 'Could not load the permissions')))
      .finally(() => setLoading(false));
  }, []);

  const selected = useMemo(() => new Set(value), [value]);
  const preset = useMemo(() => new Set(presetNames), [presetNames]);

  const toggle = (names, on) => {
    const next = new Set(selected);
    names.forEach((n) => (on ? next.add(n) : next.delete(n)));
    onChange([...next]);
  };

  const note = (name) => {
    const on = selected.has(name);
    const inPreset = preset.has(name);
    if (on && !inPreset) return <span className="ml-2 text-[10px] font-semibold uppercase text-emerald-600">added</span>;
    if (!on && inPreset) return <span className="ml-2 text-[10px] font-semibold uppercase text-rose-600">removed</span>;
    if (on && inPreset) return <span className="ml-2 text-[10px] font-medium uppercase text-slate-400">department</span>;
    return null;
  };

  if (loading) return <div className="text-sm text-slate-400">Loading permissions…</div>;
  if (!tree.length) return <div className="text-sm text-slate-400">No permissions found. Ask the SuperAdmin to sync the default permissions.</div>;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {tree.map((node) => {
        const leaves = leavesOf(node);
        const ticked = leaves.filter((n) => selected.has(n)).length;
        const hasChildren = node.children && node.children.length > 0;
        return (
          <div key={node.name} className="rounded-lg border border-slate-200 bg-white p-3">
            <Checkbox
              disabled={disabled}
              label={<span className="font-semibold text-slate-800">{node.name}{!hasChildren && note(node.name)}</span>}
              checked={ticked === leaves.length}
              indeterminate={ticked > 0 && ticked < leaves.length}
              onChange={(on) => toggle(leaves, on)}
            />
            {hasChildren && (
              <div className="mt-2 flex flex-col gap-1.5 pl-6">
                {leaves.map((name) => (
                  <Checkbox
                    key={name}
                    small
                    disabled={disabled}
                    checked={selected.has(name)}
                    onChange={(on) => toggle([name], on)}
                    label={<span>{name}{note(name)}</span>}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default PermissionPicker;
