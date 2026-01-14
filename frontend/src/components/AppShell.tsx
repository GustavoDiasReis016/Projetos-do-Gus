 'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function AppShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-h-dvh bg-bg-950', className)}>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-radial-premium bg-[length:200%_200%] opacity-95 animate-shimmer" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/[0.06] via-transparent to-black/40" />
      <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-violet-500/10 to-transparent" />
      {children}
    </div>
  );
}
