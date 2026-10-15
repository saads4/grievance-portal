import React from 'react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  onClick,
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';

  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
    lg: 'px-4 py-2.5 text-base',
  };

  const variants = {
    // Navy-filled — main CTA
    primary:
      'bg-[#073B78] text-white hover:bg-[#174F8A] focus:ring-[#073B78] border border-transparent shadow-sm',
    // Outlined navy — secondary actions
    secondary:
      'bg-white text-[#073B78] hover:bg-[#DCE7F3] border border-[#073B78] focus:ring-[#073B78] shadow-sm',
    // Light blue ghost — tertiary / subtle
    outline:
      'bg-transparent text-[#073B78] hover:bg-[#DCE7F3] border border-[#b8cfea]',
    ghost:
      'bg-transparent text-[#343A40] hover:bg-[#DCE7F3] hover:text-[#073B78]',
    // Solid white button for dark backgrounds
    white:
      'bg-white text-[#073B78] hover:bg-[#DCE7F3] focus:ring-white border border-transparent shadow-sm font-semibold',
    // Outlined light button for dark backgrounds
    'outline-light':
      'bg-transparent text-white hover:bg-white/10 border border-white/40 focus:ring-white',
    // Danger stays red
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-600 border border-transparent shadow-sm',
    // Alias kept for backward compat
    brand:
      'bg-[#073B78] text-white hover:bg-[#174F8A] focus:ring-[#073B78] border border-transparent shadow-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
