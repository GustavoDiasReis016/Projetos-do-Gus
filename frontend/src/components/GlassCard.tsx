 'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function GlassCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-white/5 shadow-glow ring-1 ring-white/10 backdrop-blur-xl',
        className
      )}
    >
      {children}
    </div>
  );
}
