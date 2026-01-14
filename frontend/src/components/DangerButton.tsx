'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function DangerButton({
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
        'inline-flex h-12 items-center justify-center rounded-2xl bg-red-500/15 px-4 text-sm font-semibold text-red-200 ring-1 ring-red-400/20 backdrop-blur-xl transition hover:bg-red-500/20 active:opacity-90 disabled:opacity-40',
        className
      )}
    >
      {children}
    </button>
  );
}
