const sanitizeHtml = require('sanitize-html');
const { SlidingWindowLimiter } = require('./rateLimiter');
const { nowMs, randomPick } = require('./utils');

function sanitizeMessage(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const noHtml = sanitizeHtml(trimmed, { allowedTags: [], allowedAttributes: {} });
  const collapsed = noHtml.replace(/\s+/g, ' ');
  return collapsed.slice(0, 500);
}

class Matchmaking {
  constructor({ env, abuseStore, io }) {
    this.env = env;
    this.abuseStore = abuseStore;
    this.io = io;

    this.clients = new Map();

    this.queues = {
      text: [],
      video: [],
      shadowText: [],
      shadowVideo: []
    };
  }

  registerClient(socket, { ip, deviceId }) {
    const key = `${ip}|${deviceId || 'no_device'}`;
    const shadow = !!this.abuseStore.getShadowban(key);

    const c = {
      id: socket.id,
      ip,
      deviceId,
      key,
      shadow,
      mode: null,
      partnerId: null,
      roomId: null,
      recentPartnerKeys: [],
      lastNextAtMs: 0,
      limiter: new SlidingWindowLimiter({
        windowMs: 2000,
        maxInWindow: this.env.ABUSE_MSGS_PER_2S,
        burst: this.env.ABUSE_MSGS_BURST
      }),
      floodStrikes: 0
    };

    this.clients.set(socket.id, c);
    return c;
  }

  getClient(socketId) {
    return this.clients.get(socketId) || null;
  }

  unregisterClient(socketId) {
    this.leaveQueue(socketId);
    this._endChat(socketId, 'disconnect');
    this.clients.delete(socketId);
  }

  isBanned(client) {
    const b = this.abuseStore.getBan(client.key);
    if (!b) return null;
    return b;
  }

  joinQueue(socketId, mode) {
    const client = this.getClient(socketId);
    if (!client) return { ok: false, error: 'not_found' };

    if (mode !== 'text' && mode !== 'video') {
      return { ok: false, error: 'invalid_mode' };
    }

    const ban = this.isBanned(client);
    if (ban) {
      return { ok: false, error: 'banned', ban };
    }

    if (client.partnerId) {
      return { ok: false, error: 'in_chat' };
    }

    client.mode = mode;

    const qName = client.shadow ? this._shadowQueueName(mode) : mode;
    this._removeFromQueue(qName, socketId);

    this.queues[qName].push(socketId);

    return { ok: true, matched: this._tryMatch(qName) };
  }

  leaveQueue(socketId) {
    const client = this.getClient(socketId);
    if (!client || !client.mode) return;

    const qName = client.shadow ? this._shadowQueueName(client.mode) : client.mode;
    this._removeFromQueue(qName, socketId);
  }

  canNext(socketId) {
    const client = this.getClient(socketId);
    if (!client) return { ok: false, error: 'not_found' };

    const t = nowMs();
    const delta = t - (client.lastNextAtMs || 0);
    if (delta < this.env.NEXT_COOLDOWN_MS) {
      return { ok: false, error: 'cooldown', remainingMs: this.env.NEXT_COOLDOWN_MS - delta };
    }

    client.lastNextAtMs = t;
    return { ok: true };
  }

  handleNext(socketId) {
    const client = this.getClient(socketId);
    if (!client) return { ok: false, error: 'not_found' };

    const cool = this.canNext(socketId);
    if (!cool.ok) return cool;

    const mode = client.mode;
    const qName = client.shadow ? this._shadowQueueName(mode) : mode;

    this._endChat(socketId, 'next');
    this.leaveQueue(socketId);

    this.queues[qName].push(socketId);
    return { ok: true, matched: this._tryMatch(qName) };
  }

  handleStop(socketId) {
    this.leaveQueue(socketId);
    this._endChat(socketId, 'stop');
  }

  handleMessage(socketId, rawMessage) {
    const client = this.getClient(socketId);
    if (!client) return;

    if (!client.partnerId) return;

    if (!client.limiter.allow()) {
      client.floodStrikes += 1;
      this.abuseStore.logAbuse({ client, kind: 'flood', detail: `strike:${client.floodStrikes}` }).catch(() => {});
      if (client.floodStrikes >= 3) {
        this.abuseStore.ban({ key: client.key, reason: 'flood' }).catch(() => {});
        this._endChat(socketId, 'banned');
        return;
      }
      return;
    }

    const msg = sanitizeMessage(rawMessage);
    if (!msg) return;

    this._emitToPartner(socketId, 'chat:message', {
      id: `${nowMs()}_${Math.random().toString(16).slice(2)}`,
      text: msg,
      ts: nowMs()
    });
  }

  handleReport(socketId, { reason }) {
    const reporter = this.getClient(socketId);
    if (!reporter || !reporter.partnerId) return;

    const reportedSocketId = reporter.partnerId;
    const reported = this.getClient(reportedSocketId);
    if (!reported) return;

    const mode = reporter.mode || 'text';

    this.abuseStore
      .logReport({ reporter, reported, mode, reason })
      .catch(() => {});

    this.abuseStore
      .applyReportPenalty({ reportedKey: reported.key, reason })
      .catch(() => {});

    this._endChat(socketId, 'report');
  }

  relayWebrtc(socketId, event, payload) {
    const client = this.getClient(socketId);
    if (!client || !client.partnerId) return;
    this._emitToPartner(socketId, event, payload);
  }

  _shadowQueueName(mode) {
    return mode === 'video' ? 'shadowVideo' : 'shadowText';
  }

  _removeFromQueue(queueName, socketId) {
    const q = this.queues[queueName];
    if (!q) return;
    const idx = q.indexOf(socketId);
    if (idx >= 0) q.splice(idx, 1);
  }

  _tryMatch(queueName) {
    const q = this.queues[queueName];
    if (!q || q.length < 2) return false;

    let attempts = 0;
    while (q.length >= 2 && attempts < 20) {
      attempts += 1;

      const aId = randomPick(q);
      if (!aId) return false;
      this._removeFromQueue(queueName, aId);

      const a = this.getClient(aId);
      if (!a || a.partnerId) continue;

      let bId = null;
      for (let i = 0; i < q.length; i += 1) {
        const candidateId = q[i];
        const b = this.getClient(candidateId);
        if (!b || b.partnerId) continue;
        if (a.recentPartnerKeys.includes(b.key)) continue;
        if (b.recentPartnerKeys.includes(a.key)) continue;
        bId = candidateId;
        break;
      }

      if (!bId) {
        q.push(aId);
        continue;
      }

      this._removeFromQueue(queueName, bId);
      const b = this.getClient(bId);
      if (!b) {
        q.push(aId);
        continue;
      }

      const roomId = `room_${aId}_${bId}_${nowMs()}`;
      a.partnerId = bId;
      b.partnerId = aId;
      a.roomId = roomId;
      b.roomId = roomId;

      a.recentPartnerKeys.unshift(b.key);
      b.recentPartnerKeys.unshift(a.key);

      a.recentPartnerKeys = a.recentPartnerKeys.slice(0, this.env.AVOID_REMATCH_WINDOW);
      b.recentPartnerKeys = b.recentPartnerKeys.slice(0, this.env.AVOID_REMATCH_WINDOW);

      const initiatorForA = a.id < b.id;

      this.io.to(a.id).emit('match', {
        mode: a.mode,
        initiator: initiatorForA
      });
      this.io.to(b.id).emit('match', {
        mode: b.mode,
        initiator: !initiatorForA
      });

      return true;
    }

    return false;
  }

  _emitToPartner(socketId, event, payload) {
    const client = this.getClient(socketId);
    if (!client || !client.partnerId) return;
    this.io.to(client.partnerId).emit(event, payload);
  }

  _endChat(socketId, reason) {
    const client = this.getClient(socketId);
    if (!client || !client.partnerId) return;

    const partnerId = client.partnerId;
    const partner = this.getClient(partnerId);

    client.partnerId = null;
    client.roomId = null;

    this.io.to(socketId).emit('chat:ended', { reason });

    if (partner) {
      partner.partnerId = null;
      partner.roomId = null;
      this.io.to(partnerId).emit('chat:ended', { reason: 'partner_left' });
    }
  }
}

module.exports = { Matchmaking };
