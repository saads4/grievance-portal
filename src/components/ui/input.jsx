import React from 'react';

const fieldBase =
  'w-full rounded-md border bg-white px-3 py-2 text-sm text-[#343A40] placeholder:text-slate-400 focus:outline-none focus:ring-1 transition-colors disabled:bg-[#F3F5F8] disabled:text-slate-500';

const fieldNormal = 'border-[#b8cfea] focus:border-[#073B78] focus:ring-[#073B78]';
const fieldError  = 'border-rose-400 focus:ring-rose-400';

export function Input({
  label,
  id,
  type = 'text',
  error,
  helperText,
  required = false,
  className = '',
  ...props
}) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#343A40] mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <input
        id={id}
        type={type}
        required={required}
        className={`${fieldBase} ${error ? fieldError : fieldNormal} ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-rose-600 mt-1">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  id,
  rows = 3,
  error,
  helperText,
  required = false,
  className = '',
  ...props
}) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#343A40] mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        required={required}
        className={`${fieldBase} ${error ? fieldError : fieldNormal} ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-rose-600 mt-1">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  id,
  options = [],
  error,
  helperText,
  required = false,
  className = '',
  children,
  ...props
}) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#343A40] mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <select
        id={id}
        required={required}
        className={`${fieldBase} ${error ? fieldError : fieldNormal} ${className}`}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {error ? (
        <p className="text-xs text-rose-600 mt-1">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
}
