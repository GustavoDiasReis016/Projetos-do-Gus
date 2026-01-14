import { AppShell } from '@/components/AppShell';
import { GlassCard } from '@/components/GlassCard';

export default function Loading() {
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-2xl px-5 pb-10 pt-8">
        <GlassCard className="p-5">
          <div className="h-4 w-40 animate-pulse rounded bg-white/10" />
          <div className="mt-4 h-3 w-full animate-pulse rounded bg-white/10" />
          <div className="mt-2 h-3 w-5/6 animate-pulse rounded bg-white/10" />
          <div className="mt-6 grid gap-3">
            <div className="h-12 w-full animate-pulse rounded-2xl bg-white/10" />
            <div className="h-12 w-full animate-pulse rounded-2xl bg-white/10" />
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
