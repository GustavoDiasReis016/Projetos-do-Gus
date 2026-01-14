'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { ChatHeader } from '@/components/ChatHeader';
import { GlassCard } from '@/components/GlassCard';
import { SecondaryButton } from '@/components/SecondaryButton';
import { DangerButton } from '@/components/DangerButton';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useSocket } from '@/lib/useSocket';
import type {
  ChatEndedPayload,
  CooldownPayload,
  MatchPayload,
  QueueStatusPayload,
  UiErrorPayload
} from '@/lib/socketTypes';

type Status = 'idle' | 'searching' | 'connected';

function parseStunUrls(): string[] {
  const raw = process.env.NEXT_PUBLIC_STUN_URLS || '';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function VideoChatPage() {
  const { socket, state } = useSocket();

  const [status, setStatus] = useState<Status>('idle');
  const [toast, setToast] = useState('');
  const [cooldownMs, setCooldownMs] = useState(0);

  const [camAllowed, setCamAllowed] = useState<boolean | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [remoteVisible, setRemoteVisible] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const isInitiatorRef = useRef(false);
  const negotiatingRef = useRef(false);

  const stunUrls = useMemo(() => parseStunUrls(), []);

  const teardownPeer = async () => {
    setRemoteVisible(false);

    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;

    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }

    if (localStreamRef.current) {
      for (const t of localStreamRef.current.getTracks()) t.stop();
      localStreamRef.current = null;
    }

    remoteStreamRef.current = null;
    setCameraOn(false);
  };

  const initPeer = async () => {
    if (!socket) return;

    const pc = new RTCPeerConnection({
      iceServers: stunUrls.length ? [{ urls: stunUrls }] : []
    });

    pcRef.current = pc;
    remoteStreamRef.current = new MediaStream();

    pc.ontrack = (ev) => {
      if (!remoteStreamRef.current) return;
      for (const track of ev.streams[0].getTracks()) {
        remoteStreamRef.current.addTrack(track);
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
      }

      window.setTimeout(() => setRemoteVisible(true), 3000);
    };

    pc.onicecandidate = (ev) => {
      if (!ev.candidate) return;
      socket.emit('webrtc:ice', { candidate: ev.candidate });
    };

    pc.onnegotiationneeded = async () => {
      if (!isInitiatorRef.current) return;
      if (negotiatingRef.current) return;
      try {
        negotiatingRef.current = true;
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:offer', { sdp: offer });
      } catch {
        // ignore
      } finally {
        negotiatingRef.current = false;
      }
    };

    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === 'failed' || s === 'disconnected' || s === 'closed') {
        setToast('Conexão instável. Tentando novamente…');
        setTimeout(() => setToast(''), 1500);
      }
    };

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        pc.addTrack(track, localStreamRef.current);
      }
    }
  };

  const requestCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      localStreamRef.current = stream;
      setCamAllowed(true);
      setCameraOn(true);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      socket?.emit('webrtc:camera', { on: true });
    } catch {
      setCamAllowed(false);
      setCameraOn(false);
      socket?.emit('webrtc:camera', { on: false });
    }
  };

  useEffect(() => {
    if (!socket) return;

    const onMatch = async (p: MatchPayload) => {
      setStatus('connected');
      setToast('Conectado');
      setTimeout(() => setToast(''), 1200);

      await teardownPeer();
      await requestCamera();
      await initPeer();

      const initiator = !!p?.initiator;
      isInitiatorRef.current = initiator;
      if (initiator) {
        const offer = await pcRef.current!.createOffer();
        await pcRef.current!.setLocalDescription(offer);
        socket.emit('webrtc:offer', { sdp: offer });
      }
    };

    const onQueueStatus = (p: QueueStatusPayload) => {
      if (p.status === 'idle') setStatus('idle');
      if (p.status === 'searching') setStatus('searching');
    };

    const onEnded = async (p: ChatEndedPayload) => {
      const reason = p?.reason;
      if (reason === 'partner_left') {
        setStatus('searching');
        socket.emit('queue:join', { mode: 'video' });
      }
      setToast(reason === 'partner_left' ? 'A outra pessoa saiu' : 'Chat encerrado');
      setTimeout(() => setToast(''), 1500);
      await teardownPeer();
    };

    const onCooldown = (p: CooldownPayload) => {
      setCooldownMs(Number(p.remainingMs || 0));
    };

    const onOffer = async (p: { sdp?: RTCSessionDescriptionInit }) => {
      if (!pcRef.current) return;
      if (!p?.sdp) return;
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(p.sdp));
      const answer = await pcRef.current.createAnswer();
      await pcRef.current.setLocalDescription(answer);
      socket.emit('webrtc:answer', { sdp: answer });
    };

    const onAnswer = async (p: { sdp?: RTCSessionDescriptionInit }) => {
      if (!pcRef.current) return;
      if (!p?.sdp) return;
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(p.sdp));
    };

    const onIce = async (p: { candidate?: RTCIceCandidateInit }) => {
      if (!pcRef.current) return;
      if (!p?.candidate) return;
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(p.candidate));
      } catch {
        // ignore
      }
    };

    const onUiError = (p: UiErrorPayload) => {
      if (p?.message) {
        setToast(p.message);
        setTimeout(() => setToast(''), 1800);
      }
    };

    socket.on('match', onMatch);
    socket.on('queue:status', onQueueStatus);
    socket.on('chat:ended', onEnded);
    socket.on('cooldown', onCooldown);
    socket.on('webrtc:offer', onOffer);
    socket.on('webrtc:answer', onAnswer);
    socket.on('webrtc:ice', onIce);
    socket.on('error:ui', onUiError);

    return () => {
      socket.off('match', onMatch);
      socket.off('queue:status', onQueueStatus);
      socket.off('chat:ended', onEnded);
      socket.off('cooldown', onCooldown);
      socket.off('webrtc:offer', onOffer);
      socket.off('webrtc:answer', onAnswer);
      socket.off('webrtc:ice', onIce);
      socket.off('error:ui', onUiError);
      teardownPeer();
    };
  }, [socket, stunUrls]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('queue:join', { mode: 'video' });
    setStatus('searching');
    return () => {
      socket.emit('chat:stop');
    };
  }, [socket]);

  useEffect(() => {
    if (!cooldownMs) return;
    const id = window.setInterval(() => {
      setCooldownMs((v) => (v <= 250 ? 0 : v - 250));
    }, 250);
    return () => window.clearInterval(id);
  }, [cooldownMs]);

  const next = () => {
    if (!socket) return;
    if (cooldownMs > 0) {
      setToast(`Aguarde ${Math.ceil(cooldownMs / 1000)}s`);
      setTimeout(() => setToast(''), 1200);
      return;
    }
    setStatus('searching');
    socket.emit('chat:next');
  };

  const toggleCamera = async () => {
    if (state.banned) return;

    if (!cameraOn) {
      await requestCamera();
      if (pcRef.current && localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pcRef.current.addTrack(track, localStreamRef.current);
        }
      }
      return;
    }

    if (localStreamRef.current) {
      if (pcRef.current) {
        for (const sender of pcRef.current.getSenders()) {
          if (sender.track && (sender.track.kind === 'video' || sender.track.kind === 'audio')) {
            try {
              pcRef.current.removeTrack(sender);
            } catch {
              // ignore
            }
          }
        }
      }
      for (const t of localStreamRef.current.getTracks()) t.stop();
      localStreamRef.current = null;
    }

    if (localVideoRef.current) localVideoRef.current.srcObject = null;

    setCameraOn(false);
    setCamAllowed(false);
    socket?.emit('webrtc:camera', { on: false });
  };

  const report = () => {
    if (!socket) return;
    socket.emit('report', { reason: 'abuse' });
    setStatus('searching');
    socket.emit('queue:join', { mode: 'video' });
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
      <div className="mx-auto flex h-dvh w-full max-w-3xl flex-col px-4 pb-5 pt-4">
        <ChatHeader title="Chat por vídeo" subtitle={statusText} />

        <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-5">
          <GlassCard className="relative min-h-0 overflow-hidden md:col-span-3">
            <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-500/10 via-violet-500/10 to-sky-500/10" />
            <div className="relative h-full">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className={`h-full w-full object-cover transition-opacity duration-300 ${
                  remoteVisible ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {!remoteVisible ? (
                <div className="absolute inset-0 grid place-items-center">
                  <div className="text-center text-sm text-white/70">
                    {status === 'connected'
                      ? 'Aguardando vídeo… (delay de segurança)'
                      : 'Conectando…'}
                  </div>
                </div>
              ) : null}

              <div className="absolute bottom-3 right-3 h-28 w-20 overflow-hidden rounded-xl bg-black/30 ring-1 ring-white/15 sm:h-32 sm:w-24">
                <video ref={localVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
              </div>
            </div>
          </GlassCard>

          <GlassCard className="min-h-0 md:col-span-2">
            <div className="p-4">
              <div className="text-sm font-medium">Controles</div>
              <div className="mt-1 text-xs text-white/60">
                A câmera só liga após o match. Se você negar permissão, o chat continua sem vídeo.
              </div>

              <div className="mt-4 grid gap-2">
                <SecondaryButton disabled={!socket || Boolean(state.banned)} onClick={next}>
                  {cooldownMs > 0 ? `Próximo (${Math.ceil(cooldownMs / 1000)}s)` : 'Próximo'}
                </SecondaryButton>

                <PrimaryButton
                  disabled={!socket || status !== 'connected' || Boolean(state.banned)}
                  onClick={toggleCamera}
                >
                  {cameraOn ? 'Desligar câmera' : 'Ligar câmera'}
                </PrimaryButton>

                <DangerButton disabled={!socket || status !== 'connected'} onClick={report}>
                  Denunciar
                </DangerButton>
              </div>

              <div className="mt-4 rounded-xl bg-white/5 p-3 text-xs text-white/70 ring-1 ring-white/10">
                <div className="font-medium text-white">Status</div>
                <div className="mt-2">
                  - Câmera: {cameraOn ? 'ligada' : 'desligada'}
                </div>
                <div>
                  - Permissão: {camAllowed === null ? 'pendente' : camAllowed ? 'ok' : 'negada'}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {toast ? <div className="mt-3 text-center text-xs text-white/70">{toast}</div> : null}
      </div>
    </AppShell>
  );
}
