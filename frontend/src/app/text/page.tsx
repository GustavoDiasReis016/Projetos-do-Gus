'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { ChatHeader } from '@/components/ChatHeader';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { DangerButton } from '@/components/DangerButton';
import { useSocket } from '@/lib/useSocket';
import { cn } from '@/lib/cn';
import type {
  ChatEndedPayload,
  ChatMessagePayload,
  CooldownPayload,
  MatchPayload,
  QueueStatusPayload,
  UiErrorPayload
} from '@/lib/socketTypes';

type Status = 'idle' | 'searching' | 'connected';

type ChatMsg = {
  id: string;
  text: string;
  mine: boolean;
  ts: number;
};

export default function TextChatPage() {
  const { socket, state } = useSocket();

  const [status, setStatus] = useState<Status>('idle');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [cooldownMs, setCooldownMs] = useState<number>(0);
  const [toast, setToast] = useState<string>('');

  const listRef = useRef<HTMLDivElement | null>(null);
  const localLimiterRef = useRef<number[]>([]);
  const lastSendAtRef = useRef<number>(0);

  const canSend = useMemo(() => {
    if (status !== 'connected') return false;
    if (!input.trim()) return false;
    if (state.banned) return false;
    return true;
  }, [status, input, state.banned]);

  useEffect(() => {
    if (!socket) return;

    const onMatch = (_p: MatchPayload) => {
      setStatus('connected');
      setToast('Conectado');
      setTimeout(() => setToast(''), 1200);
    };

    const onQueueStatus = (p: QueueStatusPayload) => {
      if (p.status === 'idle') setStatus('idle');
      if (p.status === 'searching') setStatus('searching');
    };

    const onMsg = (p: ChatMessagePayload) => {
      if (!p.text || !p.id) return;
      setMessages((prev) => [...prev, { id: p.id, text: p.text, mine: false, ts: p.ts || Date.now() }]);
    };

    const onEnded = (p: ChatEndedPayload) => {
      const reason = p?.reason;
      if (reason === 'partner_left') {
        setStatus('searching');
        socket.emit('queue:join', { mode: 'text' });
      }
      setToast(reason === 'partner_left' ? 'A outra pessoa saiu' : 'Chat encerrado');
      setTimeout(() => setToast(''), 1500);
    };

    const onCooldown = (p: CooldownPayload) => {
      setCooldownMs(Number(p.remainingMs || 0));
    };

    const onUiError = (p: UiErrorPayload) => {
      if (p?.message) {
        setToast(p.message);
        setTimeout(() => setToast(''), 1800);
      }
    };

    socket.on('match', onMatch);
    socket.on('queue:status', onQueueStatus);
    socket.on('chat:message', onMsg);
    socket.on('chat:ended', onEnded);
    socket.on('cooldown', onCooldown);
    socket.on('error:ui', onUiError);

    return () => {
      socket.off('match', onMatch);
      socket.off('queue:status', onQueueStatus);
      socket.off('chat:message', onMsg);
      socket.off('chat:ended', onEnded);
      socket.off('cooldown', onCooldown);
      socket.off('error:ui', onUiError);
    };
  }, [socket]);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, status]);

  useEffect(() => {
    if (!cooldownMs) return;
    const id = window.setInterval(() => {
      setCooldownMs((v) => (v <= 250 ? 0 : v - 250));
    }, 250);
    return () => window.clearInterval(id);
  }, [cooldownMs]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('queue:join', { mode: 'text' });
    setStatus('searching');
    return () => {
      socket.emit('chat:stop');
    };
  }, [socket]);

  const send = () => {
    if (!socket) return;
    if (!canSend) return;

    const now = Date.now();
    if (now - lastSendAtRef.current < 350) {
      setToast('Calma aí…');
      setTimeout(() => setToast(''), 900);
      return;
    }
    lastSendAtRef.current = now;

    const windowMs = 2000;
    const maxInWindow = 6;
    localLimiterRef.current = localLimiterRef.current.filter((t) => now - t < windowMs);
    if (localLimiterRef.current.length >= maxInWindow) {
      setToast('Você está enviando rápido demais');
      setTimeout(() => setToast(''), 1100);
      return;
    }
    localLimiterRef.current.push(now);

    const text = input.trim().slice(0, 500);
    const id = `${now}_${Math.random().toString(16).slice(2)}`;

    setMessages((prev) => [...prev, { id, text, mine: true, ts: now }]);
    setInput('');
    socket.emit('chat:message', { text });
  };

  const next = () => {
    if (!socket) return;
    if (cooldownMs > 0) {
      setToast(`Aguarde ${Math.ceil(cooldownMs / 1000)}s`);
      setTimeout(() => setToast(''), 1200);
      return;
    }
    setMessages([]);
    setStatus('searching');
    socket.emit('chat:next');
  };

  const stop = () => {
    if (!socket) return;
    setStatus('idle');
    socket.emit('chat:stop');
  };

  const report = () => {
    if (!socket) return;
    socket.emit('report', { reason: 'abuse' });
    setMessages([]);
    setStatus('searching');
    socket.emit('queue:join', { mode: 'text' });
    setToast('Denúncia enviada');
    setTimeout(() => setToast(''), 1200);
  };

  const statusText =
    state.banned
      ? 'Banido temporariamente'
      : status === 'searching'
        ? 'Procurando alguém…'
        : status === 'connected'
          ? 'Conectado'
          : 'Pronto';

  return (
    <AppShell>
      <div className="mx-auto flex h-dvh w-full max-w-2xl flex-col px-4 pb-5 pt-4">
        <ChatHeader title="Chat por texto" subtitle={statusText} />

        <GlassCard className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden">
          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {status === 'searching' && messages.length === 0 ? (
              <div className="mx-auto mt-10 max-w-sm text-center text-sm text-white/70">
                Conectando você com alguém…
              </div>
            ) : null}

            <div className="space-y-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'w-fit max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed',
                    m.mine
                      ? 'ml-auto bg-white/10 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.08)]'
                      : 'mr-auto bg-gradient-to-br from-fuchsia-500/15 via-violet-500/10 to-sky-500/10 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.06)]'
                  )}
                >
                  {m.text}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 p-3">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') send();
                }}
                placeholder={state.banned ? 'Você está banido no momento' : 'Digite sua mensagem…'}
                disabled={!socket || status !== 'connected' || Boolean(state.banned)}
                className="h-11 w-full rounded-xl bg-white/5 px-3 text-sm text-white outline-none ring-1 ring-white/10 placeholder:text-white/40 focus:ring-2 focus:ring-violet-500/60"
                maxLength={500}
              />
              <PrimaryButton className="h-11" disabled={!canSend} onClick={send}>
                Enviar
              </PrimaryButton>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <SecondaryButton disabled={!socket || Boolean(state.banned)} onClick={next}>
                {cooldownMs > 0 ? `Próximo (${Math.ceil(cooldownMs / 1000)}s)` : 'Próximo'}
              </SecondaryButton>
              <SecondaryButton disabled={!socket} onClick={stop}>
                Parar
              </SecondaryButton>
              <DangerButton disabled={!socket || status !== 'connected'} onClick={report}>
                Denunciar
              </DangerButton>
            </div>

            {toast ? (
              <div className="mt-3 text-center text-xs text-white/70">{toast}</div>
            ) : null}
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}
