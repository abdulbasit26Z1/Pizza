import React from 'react';

export type TactileVariant =
  | 'crimson'
  | 'emerald'
  | 'sky'
  | 'amber'
  | 'rose'
  | 'graphite'
  | 'porcelain';

export type TactileSize = 'sm' | 'md' | 'lg' | 'icon';

interface TactileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TactileVariant;
  size?: TactileSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<TactileVariant, string> = {
  crimson:
    'bg-gradient-to-b from-red-500 via-red-600 to-red-700 text-white border border-red-700 border-t-red-300/70 shadow-[0_4px_0_#991b1b,0_8px_16px_-4px_rgba(185,28,28,0.4)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#991b1b,0_2px_6px_-2px_rgba(185,28,28,0.35)]',
  emerald:
    'bg-gradient-to-b from-emerald-500 via-emerald-600 to-emerald-700 text-white border border-emerald-700 border-t-emerald-300/70 shadow-[0_4px_0_#065f46,0_8px_16px_-4px_rgba(5,150,105,0.38)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#065f46,0_2px_6px_-2px_rgba(5,150,105,0.3)]',
  sky:
    'bg-gradient-to-b from-sky-500 via-sky-600 to-sky-700 text-white border border-sky-700 border-t-sky-300/70 shadow-[0_4px_0_#075985,0_8px_16px_-4px_rgba(2,132,199,0.38)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#075985,0_2px_6px_-2px_rgba(2,132,199,0.3)]',
  amber:
    'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-slate-950 border border-amber-600 border-t-amber-200/90 shadow-[0_4px_0_#92400e,0_8px_16px_-4px_rgba(217,119,6,0.35)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#92400e,0_2px_6px_-2px_rgba(217,119,6,0.3)]',
  rose:
    'bg-gradient-to-b from-rose-500 via-rose-600 to-rose-700 text-white border border-rose-700 border-t-rose-300/70 shadow-[0_4px_0_#881337,0_8px_16px_-4px_rgba(225,29,72,0.38)] hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#881337,0_2px_6px_-2px_rgba(225,29,72,0.3)]',
  graphite:
    'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 text-white border border-slate-900 border-t-slate-500/60 shadow-[0_4px_0_#020617,0_8px_16px_-4px_rgba(15,23,42,0.4)] hover:brightness-110 active:translate-y-[3px] active:shadow-[0_1px_0_#020617,0_2px_6px_-2px_rgba(15,23,42,0.35)]',
  porcelain:
    'bg-gradient-to-b from-white via-slate-50 to-slate-100 text-slate-900 border border-slate-300 border-t-white shadow-[0_4px_0_#cbd5e1,0_6px_12px_-4px_rgba(15,23,42,0.14)] hover:from-white hover:to-slate-50 active:translate-y-[3px] active:shadow-[0_1px_0_#cbd5e1,0_2px_4px_-2px_rgba(15,23,42,0.12)]'
};

const DISABLED_CLASSES =
  'bg-slate-200 text-slate-400 border border-slate-300 shadow-[0_2px_0_#cbd5e1] cursor-not-allowed pointer-events-none';

const SIZE_CLASSES: Record<TactileSize, string> = {
  sm: 'min-h-[40px] px-3 py-1.5 text-xs rounded-xl',
  md: 'min-h-[44px] px-4 py-2.5 text-xs sm:text-sm rounded-xl',
  lg: 'min-h-[52px] sm:min-h-[58px] px-5 py-3 text-sm sm:text-base rounded-2xl',
  icon: 'min-h-[44px] min-w-[44px] p-2 rounded-xl'
};

export const TactileButton: React.FC<TactileButtonProps> = ({
  variant = 'porcelain',
  size = 'md',
  fullWidth = false,
  disabled = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-bold tracking-tight whitespace-nowrap shrink-0 select-none touch-manipulation transition-[transform,box-shadow,filter] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-1 ${
        SIZE_CLASSES[size]
      } ${disabled ? DISABLED_CLASSES : VARIANT_CLASSES[variant]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
