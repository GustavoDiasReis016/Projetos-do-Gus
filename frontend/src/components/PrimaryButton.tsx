'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const primaryButtonClass =
  'inline-flex h-12 items-center justify-center rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 px-4 text-sm font-semibold text-white shadow-glow transition-all duration-200 will-change-transform hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_12px_40px_rgba(0,0,0,0.6),0_0_110px_rgba(124,58,237,0.22)] hover:brightness-[1.05] hover:scale-[1.01] active:opacity-90 active:scale-[0.99] disabled:opacity-40 disabled:hover:scale-100';

export function PrimaryButton({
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
        primaryButtonClass,
        className
      )}
    >
      {children}
    </button>
  );
}
