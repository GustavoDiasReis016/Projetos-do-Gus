const { nowMs } = require('./utils');

function minutesFromNow(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

class AbuseStore {
  constructor({ env, models }) {
    this.env = env;
    this.models = models;

    this.reportCounts = new Map();
    this.bans = new Map();
    this.shadowbans = new Map();

    this._gcTimer = setInterval(() => this.gc(), 30 * 1000).unref?.();
  }

  gc() {
    const t = nowMs();
    for (const [k, v] of this.bans.entries()) {
      if (v.expiresAtMs <= t) this.bans.delete(k);
    }
    for (const [k, v] of this.shadowbans.entries()) {
      if (v.expiresAtMs <= t) this.shadowbans.delete(k);
    }
  }

  getBan(key) {
    const b = this.bans.get(key);
    if (!b) return null;
    if (b.expiresAtMs <= nowMs()) {
      this.bans.delete(key);
      return null;
    }
    return b;
  }

  getShadowban(key) {
    const b = this.shadowbans.get(key);
    if (!b) return null;
    if (b.expiresAtMs <= nowMs()) {
      this.shadowbans.delete(key);
      return null;
    }
    return b;
  }

  async logReport({ reporter, reported, mode, reason }) {
    if (!this.models?.Report) return;
    await this.models.Report.create({
      reporterKey: reporter.key,
      reporterIp: reporter.ip,
      reporterDeviceId: reporter.deviceId,
      reportedKey: reported.key,
      reportedIp: reported.ip,
      reportedDeviceId: reported.deviceId,
      mode,
      reason
    });
  }

  async logAbuse({ client, kind, detail }) {
    if (!this.models?.AbuseEvent) return;
    await this.models.AbuseEvent.create({
      key: client.key,
      ip: client.ip,
      deviceId: client.deviceId,
      kind,
      detail
    });
  }

  async applyReportPenalty({ reportedKey, reason }) {
    const current = this.reportCounts.get(reportedKey) || 0;
    const next = current + 1;
    this.reportCounts.set(reportedKey, next);

    if (next >= this.env.REPORT_BAN_THRESHOLD) {
      await this.ban({ key: reportedKey, reason: `reports:${reason}` });
      return { action: 'ban', count: next };
    }

    if (next >= this.env.SHADOWBAN_THRESHOLD) {
      await this.shadowban({ key: reportedKey, reason: `reports:${reason}` });
      return { action: 'shadowban', count: next };
    }

    return { action: 'count', count: next };
  }

  async ban({ key, reason }) {
    const expiresAt = minutesFromNow(this.env.BAN_DURATION_MINUTES);
    const expiresAtMs = expiresAt.getTime();

    this.bans.set(key, { reason, expiresAtMs });

    if (this.models?.Ban) {
      await this.models.Ban.create({ key, type: 'ban', reason, expiresAt });
    }
  }

  async shadowban({ key, reason }) {
    const expiresAt = hoursFromNow(24);
    const expiresAtMs = expiresAt.getTime();

    this.shadowbans.set(key, { reason, expiresAtMs });

    if (this.models?.Ban) {
      await this.models.Ban.create({ key, type: 'shadowban', reason, expiresAt });
    }
  }
}

module.exports = { AbuseStore };
