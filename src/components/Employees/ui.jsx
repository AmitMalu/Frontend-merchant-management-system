import React from 'react';
import { X } from 'lucide-react';

// Small building blocks shared by the Employee Management screens.

export const Pill = ({ text, className }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${className}`}>{text}</span>
);

export const card = 'rounded-xl border border-slate-200 bg-white shadow-sm';
export const th = 'px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500';
export const td = 'px-4 py-3 align-middle text-sm text-slate-700';

const inputClass = (error) =>
  `w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400 ${error ? 'border-rose-400' : 'border-slate-300'} disabled:bg-slate-100`;

export const Field = ({ label, required, hint, error, children }) => (
  <label className="flex flex-col gap-1 text-sm">
    {label && (
      <span className="font-medium text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
    )}
    {children}
    {hint && !error && <span className="text-xs text-slate-400">{hint}</span>}
    {error && <span className="text-xs text-rose-600">{error}</span>}
  </label>
);

export const TextInput = ({ label, required, hint, error, className = '', ...props }) => (
  <Field label={label} required={required} hint={hint} error={error}>
    <input className={`${inputClass(error)} ${className}`} {...props} />
  </Field>
);

export const SelectInput = ({ label, required, hint, error, options, placeholder, ...props }) => (
  <Field label={label} required={required} hint={hint} error={error}>
    <select className={inputClass(error)} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </Field>
);

export const TextArea = ({ label, hint, ...props }) => (
  <Field label={label} hint={hint}>
    <textarea rows={2} className={inputClass(false)} {...props} />
  </Field>
);

/** Toggle chips, for example the weekly-off days. */
export const ChipGroup = ({ label, hint, options, value, onChange }) => (
  <Field label={label} hint={hint}>
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition ${on ? 'bg-teal-600 text-white ring-teal-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  </Field>
);

export const Checkbox = ({ label, checked, onChange, indeterminate, disabled, small }) => (
  <label className={`flex items-center gap-2 ${small ? 'text-[13px]' : 'text-sm'} text-slate-700`}>
    <input
      type="checkbox"
      className="h-4 w-4 rounded border-slate-300 text-teal-600"
      checked={checked}
      disabled={disabled}
      ref={(el) => el && (el.indeterminate = !!indeterminate)}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span>{label}</span>
  </label>
);

export const Switch = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 text-sm text-slate-700">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition ${checked ? 'bg-teal-600' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
    {label}
  </label>
);

export const Btn = ({ variant = 'default', loading, children, className = '', ...props }) => {
  const styles = {
    primary: 'bg-teal-600 text-white hover:bg-teal-700',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
    default: 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50',
    subtle: 'text-slate-600 hover:bg-slate-100',
  }[variant];
  return (
    <button
      type="button"
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-60 ${styles} ${className}`}
      {...props}
    >
      {loading ? 'Please wait…' : children}
    </button>
  );
};

export const Modal = ({ title, onClose, size = 'lg', children }) => (
  <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4" onMouseDown={onClose}>
    <div
      className={`mt-10 w-full rounded-xl bg-white shadow-xl ${{ md: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size]}`}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <div className="font-semibold text-slate-900">{title}</div>
        <button type="button" onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Close">
          <X size={18} />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
);

export const PageHeader = ({ icon, title, subtitle, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
        {React.createElement(icon, { size: 22 })}
      </span>
      <div>
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
    </div>
    <div className="flex gap-2">{children}</div>
  </div>
);

export const NoAccess = ({ text }) => (
  <div className={`${card} p-8 text-center text-sm text-slate-500`}>{text || 'You do not have access to this page.'}</div>
);
