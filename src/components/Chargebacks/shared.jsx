import React, { useRef } from 'react';
import { FileText, Image as ImageIcon, Paperclip, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { Pill } from '../Employees/ui';
import {
  ALLOWED_FILE_TYPES, chargebackApi, downloadErrorMessage, fileSize, MAX_FILE_BYTES, MAX_FILES, PRIORITY_STYLE,
  priorityLabel, STATUS_STYLE, STATUSES,
} from './chargebackApi';

// Small pieces shared by the chargeback screens. The basic building blocks (cards, inputs, modal) come from the
// Team Roles screens so the whole portal looks the same.

export const StatusPill = ({ status, label }) => (
  <Pill text={label || STATUSES.find((s) => s.value === status)?.label || status} className={STATUS_STYLE[status] || STATUS_STYLE.CLOSED} />
);

export const PriorityPill = ({ priority }) => <Pill text={priorityLabel(priority)} className={PRIORITY_STYLE[priority] || PRIORITY_STYLE.LOW} />;

/** Label above a value, for the case information panel. */
export const Info = ({ label, children, mono }) => (
  <div className="min-w-0">
    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
    <div className={`break-words text-sm text-slate-800 ${mono ? 'font-mono text-xs' : ''}`}>{children === null || children === undefined || children === '' ? '-' : children}</div>
  </div>
);

/** Why a file cannot be attached, or null when it is fine. The server checks again, including the file content. */
const fileProblem = (file) => {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!ALLOWED_FILE_TYPES.includes(ext)) return `"${file.name}" is not allowed. Only PDF, JPG and PNG files can be attached.`;
  if (file.size > MAX_FILE_BYTES) return `"${file.name}" is larger than ${MAX_FILE_BYTES / (1024 * 1024)} MB.`;
  return null;
};

/** Chooses proof files and lists them with a remove button. */
export const FilePicker = ({ label = 'Attach files', value, onChange, hint }) => {
  const input = useRef(null);

  const add = (picked) => {
    const next = [...value];
    for (const f of picked) {
      const problem = fileProblem(f);
      if (problem) { toast.error(problem); continue; }
      if (next.length >= MAX_FILES) { toast.error(`You can attach at most ${MAX_FILES} files at a time.`); break; }
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      next.push(f);
    }
    onChange(next);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => input.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
          <Paperclip size={15} /> Choose files
        </button>
        <span className="text-xs text-slate-400">{hint || `PDF, JPG or PNG, up to ${MAX_FILES} files, ${MAX_FILE_BYTES / (1024 * 1024)} MB each`}</span>
      </div>
      <input ref={input} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => add([...e.target.files])} />
      {value.length > 0 && (
        <ul className="flex flex-col gap-1">
          {value.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
              <span className="flex min-w-0 items-center gap-2"><FileText size={14} className="shrink-0 text-slate-400" /><span className="truncate">{f.name}</span><span className="text-slate-400">{fileSize(f.size)}</span></span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"><X size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/**
 * The proof files of one timeline entry (or of the whole case); each downloads through the logged-in request.
 * The admin screens use the admin download; the merchant screens pass their own (`download`).
 */
export const AttachmentLinks = ({ caseId, items, download = chargebackApi.download }) => {
  if (!items?.length) return null;
  const open = async (a) => {
    try {
      await download(caseId, a);
    } catch (e) {
      toast.error(await downloadErrorMessage(e, 'The file could not be opened'));
    }
  };
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map((a) => (
        <button key={a.id} type="button" onClick={() => open(a)} title={`${a.fileName} · ${fileSize(a.sizeBytes)}`}
          className="inline-flex max-w-[260px] items-center gap-1.5 rounded-md bg-white px-2 py-1 text-xs text-sky-700 ring-1 ring-slate-200 hover:bg-sky-50">
          {a.contentType?.startsWith('image/') ? <ImageIcon size={13} /> : <FileText size={13} />}
          <span className="truncate">{a.fileName}</span>
        </button>
      ))}
    </div>
  );
};
