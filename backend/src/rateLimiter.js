const { nowMs } = require('./utils');

class SlidingWindowLimiter {
  constructor({ windowMs, maxInWindow, burst }) {
    this.windowMs = windowMs;
    this.maxInWindow = maxInWindow;
    this.burst = burst;
    this.timestamps = [];
  }

  allow() {
    const t = nowMs();
    const minT = t - this.windowMs;
    while (this.timestamps.length > 0 && this.timestamps[0] < minT) {
      this.timestamps.shift();
    }

    if (this.timestamps.length >= this.burst) return false;
    if (this.timestamps.length >= this.maxInWindow) {
      const oldest = this.timestamps[0];
      if (t - oldest < this.windowMs) return false;
    }

    this.timestamps.push(t);
    return true;
  }
}

module.exports = { SlidingWindowLimiter };
