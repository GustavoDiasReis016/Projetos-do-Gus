'use client';

import { SocketProvider } from '@/lib/useSocket';

export function Providers({ children }: { children: React.ReactNode }) {
  return <SocketProvider>{children}</SocketProvider>;
}
