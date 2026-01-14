'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { GlassCard } from '@/components/GlassCard';
import { SecondaryButton } from '@/components/SecondaryButton';

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-2xl px-5 pb-10 pt-8">
        <h1 className="text-2xl font-semibold">Algo deu errado</h1>
        <p className="mt-2 text-sm text-white/70">
          Tente recarregar a página. Se continuar, volte para o início.
        </p>

        <GlassCard className="mt-5 p-4">
          <div className="text-xs text-white/60">{error.message}</div>
        </GlassCard>

        <div className="mt-6">
          <Link href="/" className="block">
            <SecondaryButton className="w-full">Voltar</SecondaryButton>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
