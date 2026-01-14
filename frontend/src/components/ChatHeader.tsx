'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { useSocket } from '@/lib/useSocket';

export function ChatHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const { state } = useSocket();

  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="text-lg font-semibold tracking-tight">{title}</div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-white/60">
          <motion.span
            className={cn(
              'inline-flex h-2 w-2 rounded-full',
              state.connected ? 'bg-emerald-400' : 'bg-white/30'
            )}
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
          <span>{subtitle}</span>
        </div>
        <div className="mt-1 text-[11px] text-white/45">
          Conteúdo pode ser sensível • +18 recomendado •{' '}
          <Link href="/rules" className="underline decoration-white/20 underline-offset-4">
            Regras
          </Link>
        </div>
        {state.banned ? (
          <div className="mt-1 text-xs text-red-200/90">
            Banido: {state.banned.reason}
          </div>
        ) : null}
      </div>

      <Link
        href="/"
        className="rounded-xl bg-white/5 px-3 py-2 text-xs font-medium text-white/80 ring-1 ring-white/10"
      >
        Home
      </Link>
    </div>
  );
}
