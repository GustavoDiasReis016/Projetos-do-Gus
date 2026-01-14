'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { getOrCreateDeviceId } from './deviceId';
import type { BannedPayload, UiErrorPayload } from './socketTypes';

let sharedSocket: Socket | null = null;
let disconnectTimer: number | null = null;

type SocketState = {
  connected: boolean;
  banned: null | { reason: string; expiresAtMs: number };
  lastUiError: string;
};

type SocketCtx = {
  socket: Socket | null;
  state: SocketState;
};

const Ctx = createContext<SocketCtx | null>(null);

function safeParseBanned(p: unknown): BannedPayload | null {
  if (!p || typeof p !== 'object') return null;
  const anyP = p as Record<string, unknown>;
  if (typeof anyP.reason !== 'string') return null;
  if (typeof anyP.expiresAtMs !== 'number') return null;
  return { reason: anyP.reason, expiresAtMs: anyP.expiresAtMs };
}

function safeParseUiError(p: unknown): UiErrorPayload | null {
  if (!p || typeof p !== 'object') return null;
  const anyP = p as Record<string, unknown>;
  if (typeof anyP.message !== 'string') return null;
  return { message: anyP.message };
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [banned, setBanned] = useState<SocketState['banned']>(null);
  const [lastUiError, setLastUiError] = useState('');

  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';

    if (disconnectTimer) {
      window.clearTimeout(disconnectTimer);
      disconnectTimer = null;
    }

    const s =
      sharedSocket ??
      io(url, {
        transports: ['websocket', 'polling'],
        autoConnect: true,
        auth: {
          deviceId: getOrCreateDeviceId()
        }
      });

    sharedSocket = s;

    setSocket(s);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const onBanned = (p: unknown) => {
      const ban = safeParseBanned(p);
      if (!ban) return;
      setBanned({ reason: ban.reason, expiresAtMs: ban.expiresAtMs });
    };

    const onUiError = (p: unknown) => {
      const err = safeParseUiError(p);
      if (!err) return;
      setLastUiError(err.message);

      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = window.setTimeout(() => setLastUiError(''), 3000);
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('banned', onBanned);
    s.on('error:ui', onUiError);

    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('banned', onBanned);
      s.off('error:ui', onUiError);

      // Em dev/StrictMode o React monta/desmonta rapidamente. Evita "disconnect" imediato
      // que causa spam de "WebSocket closed before the connection is established".
      disconnectTimer = window.setTimeout(() => {
        sharedSocket?.disconnect();
        sharedSocket = null;
        disconnectTimer = null;
      }, 250);
    };
  }, []);

  const value = useMemo<SocketCtx>(
    () => ({
      socket,
      state: { connected, banned, lastUiError }
    }),
    [socket, connected, banned, lastUiError]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSocket() {
  const v = useContext(Ctx);
  if (!v) {
    return {
      socket: null,
      state: { connected: false, banned: null, lastUiError: '' }
    } satisfies SocketCtx;
  }
  return v;
}
