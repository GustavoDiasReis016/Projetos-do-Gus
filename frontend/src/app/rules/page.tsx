import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { GlassCard } from '@/components/GlassCard';
import { SecondaryButton } from '@/components/SecondaryButton';

export default function RulesPage() {
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-2xl px-5 pb-10 pt-8">
        <h1 className="text-2xl font-semibold">Regras</h1>
        <p className="mt-2 text-sm text-white/70">
          Este é um chat aleatório anônimo. Use com responsabilidade.
        </p>

        <GlassCard className="mt-5">
          <div className="space-y-3 text-sm leading-relaxed text-white/80">
            <p>- Respeite a outra pessoa.</p>
            <p>- Não compartilhe dados pessoais.</p>
            <p>- Sem spam/flood.</p>
            <p>- Conteúdo sexual/assédio pode resultar em banimento.</p>
            <p>- Use o botão de denunciar sempre que necessário.</p>
          </div>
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
