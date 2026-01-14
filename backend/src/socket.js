const { z } = require('zod');
const { Matchmaking } = require('./matchmaking');
const { AbuseStore } = require('./abuseStore');
const { getModels } = require('./db');
const { getClientIp, normalizeDeviceId, safeReason } = require('./utils');

const joinSchema = z.object({ mode: z.enum(['text', 'video']) });

function attachSocketHandlers({ io, env }) {
  const models = getModels();
  const abuseStore = new AbuseStore({ env, models });
  const mm = new Matchmaking({ env, abuseStore, io });

  const emitStats = () => {
    io.emit('stats', { onlineCount: io.engine.clientsCount });
  };

  const statsTimer = setInterval(emitStats, 2000);
  statsTimer.unref?.();

  io.on('connection', (socket) => {
    emitStats();
    const ip = getClientIp(socket);
    const deviceId = normalizeDeviceId(socket.handshake.auth?.deviceId);

    const client = mm.registerClient(socket, { ip, deviceId });

    const ban = mm.isBanned(client);
    if (ban) {
      socket.emit('banned', { reason: ban.reason, expiresAtMs: ban.expiresAtMs });
    }

    socket.on('queue:join', (payload) => {
      const parsed = joinSchema.safeParse(payload);
      if (!parsed.success) {
        socket.emit('error:ui', { message: 'Modo inválido.' });
        return;
      }

      const res = mm.joinQueue(socket.id, parsed.data.mode);
      if (!res.ok) {
        if (res.error === 'banned') {
          socket.emit('banned', { reason: res.ban.reason, expiresAtMs: res.ban.expiresAtMs });
          return;
        }
        socket.emit('error:ui', { message: 'Não foi possível entrar na fila agora.' });
        return;
      }

      socket.emit('queue:status', { status: 'searching', mode: parsed.data.mode });
    });

    socket.on('queue:leave', () => {
      mm.leaveQueue(socket.id);
      socket.emit('queue:status', { status: 'idle' });
    });

    socket.on('chat:next', () => {
      const res = mm.handleNext(socket.id);
      if (!res.ok) {
        if (res.error === 'cooldown') {
          socket.emit('cooldown', { remainingMs: res.remainingMs });
          return;
        }
        socket.emit('error:ui', { message: 'Aguarde um instante.' });
        return;
      }
      socket.emit('queue:status', { status: 'searching' });
    });

    socket.on('chat:stop', () => {
      mm.handleStop(socket.id);
      socket.emit('queue:status', { status: 'idle' });
    });

    socket.on('chat:message', (payload) => {
      mm.handleMessage(socket.id, payload?.text);
    });

    socket.on('report', (payload) => {
      const reason = safeReason(payload?.reason);
      mm.handleReport(socket.id, { reason });
      socket.emit('report:ok', { ok: true });
    });

    socket.on('webrtc:offer', (payload) => mm.relayWebrtc(socket.id, 'webrtc:offer', payload));
    socket.on('webrtc:answer', (payload) => mm.relayWebrtc(socket.id, 'webrtc:answer', payload));
    socket.on('webrtc:ice', (payload) => mm.relayWebrtc(socket.id, 'webrtc:ice', payload));
    socket.on('webrtc:camera', (payload) => mm.relayWebrtc(socket.id, 'webrtc:camera', payload));

    socket.on('disconnect', () => {
      mm.unregisterClient(socket.id);
      emitStats();
    });
  });

  return { abuseStore, mm };
}

module.exports = { attachSocketHandlers };
