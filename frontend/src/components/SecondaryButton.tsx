'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const secondaryButtonClass =
  'inline-flex h-12 items-center justify-center rounded-2xl bg-white/6 px-4 text-sm font-semibold text-white ring-1 ring-white/12 backdrop-blur-xl transition-all duration-200 will-change-transform hover:bg-white/10 hover:ring-white/20 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.10),0_14px_50px_rgba(0,0,0,0.55),0_0_90px_rgba(59,130,246,0.18)] hover:scale-[1.01] active:opacity-90 active:scale-[0.99] disabled:opacity-40 disabled:hover:scale-100';

export function SecondaryButton({
  children,
  className,
  disabled,
  onClick
}: {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        secondaryButtonClass,
        className
      )}
    >
      {children}
    </button>
  );
}
