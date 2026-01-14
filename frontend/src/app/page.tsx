 'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Brand } from '@/components/Brand';
import { GlassCard } from '@/components/GlassCard';
import { primaryButtonClass } from '@/components/PrimaryButton';
import { secondaryButtonClass } from '@/components/SecondaryButton';
import { OnlineNow } from '@/components/OnlineNow';
import { LegalFooter } from '@/components/LegalFooter';
import { LoadingDots } from '@/components/LoadingDots';
import { cn } from '@/lib/cn';

export default function HomePage() {
  const [loadingTo, setLoadingTo] = useState<null | 'text' | 'video'>(null);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-2xl px-5 pb-10 pt-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="block">
            <Brand />
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mt-8"
        >
          <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            Converse com alguém agora
          </h1>
          <p className="mt-3 text-pretty text-sm leading-relaxed text-white/70 sm:text-base">
            Anônimo, sem cadastro, rápido e direto ao ponto.
          </p>
          <div className="mt-4">
            <OnlineNow />
          </div>
        </motion.div>

        <div className="mt-6 grid gap-3">
          <div>
            <Link
              href="/text"
              onClick={() => setLoadingTo('text')}
              aria-disabled={loadingTo !== null}
              className={cn(primaryButtonClass, 'w-full', loadingTo ? 'pointer-events-none' : '')}
            >
              Chat por texto
            </Link>
            <div className="mt-2 text-center text-xs text-white/60">Conectando em segundos</div>
            {loadingTo === 'text' ? (
              <div className="mt-2 flex justify-center">
                <LoadingDots />
              </div>
            ) : null}
          </div>

          <div>
            <Link
              href="/video"
              onClick={() => setLoadingTo('video')}
              aria-disabled={loadingTo !== null}
              className={cn(
                secondaryButtonClass,
                'w-full justify-center gap-2',
                loadingTo ? 'pointer-events-none' : ''
              )}
            >
              <span>Chat por vídeo</span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 ring-1 ring-emerald-400/20">
                Disponível
              </span>
            </Link>
            {loadingTo === 'video' ? (
              <div className="mt-2 flex justify-center">
                <LoadingDots />
              </div>
            ) : null}
          </div>
        </div>

        <GlassCard className="mt-6">
          <div className="grid grid-cols-3 gap-3 text-center text-xs text-white/70">
            <div>
              <div className="text-white">Anônimo</div>
              <div className="mt-0.5">sem perfil</div>
            </div>
            <div>
              <div className="text-white">Sem cadastro</div>
              <div className="mt-0.5">1 clique</div>
            </div>
            <div>
              <Link href="/rules" className="underline decoration-white/30 underline-offset-4">
                Regras
              </Link>
              <div className="mt-0.5">respeite</div>
            </div>
          </div>
        </GlassCard>

        <LegalFooter />
      </div>
    </AppShell>
  );
}
