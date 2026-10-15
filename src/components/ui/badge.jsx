import React from 'react';

export function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default:  'bg-[#DCE7F3] text-[#073B78] border-[#b8cfea]',
    primary:  'bg-[#073B78] text-white border-[#063270]',
    success:  'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning:  'bg-amber-50 text-amber-700 border-amber-200',
    danger:   'bg-rose-50 text-rose-700 border-rose-200',
    purple:   'bg-purple-50 text-purple-700 border-purple-200',
    muted:    'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${variants[variant] || variants.default} ${className}`}
    >
      {children}
    </span>
  );
}
