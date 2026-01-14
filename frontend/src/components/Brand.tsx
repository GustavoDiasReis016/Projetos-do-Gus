 'use client';

import { BetaBadge } from './BetaBadge';

export function Brand() {
  const name = process.env.NEXT_PUBLIC_APP_NAME || 'RandomChat';

  return (
    <div className="flex items-center justify-between">
      <div className="inline-flex items-center gap-2">
        <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-fuchsia-500/70 via-violet-500/70 to-sky-500/70 p-[1px] shadow-glow">
          <div className="h-full w-full rounded-2xl bg-bg-950" />
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight">{name}</div>
          <div className="text-xs text-white/50">anônimo • instantâneo</div>
        </div>
      </div>
      <BetaBadge />
    </div>
  );
}
