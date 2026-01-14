function nowMs() {
  return Date.now();
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function getClientIp(socket) {
  const xff = socket.handshake.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) return xff.split(',')[0].trim();
  const addr = socket.handshake.address;
  if (typeof addr === 'string' && addr.length > 0) return addr;
  return 'unknown';
}

function normalizeDeviceId(v) {
  if (typeof v !== 'string') return '';
  const s = v.trim();
  if (s.length < 8) return '';
  if (s.length > 128) return s.slice(0, 128);
  return s;
}

function safeReason(v) {
  if (typeof v !== 'string') return 'other';
  const s = v.trim().toLowerCase();
  if (s.length === 0) return 'other';
  if (s.length > 64) return s.slice(0, 64);
  return s;
}

function randomPick(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

module.exports = {
  nowMs,
  clamp,
  getClientIp,
  normalizeDeviceId,
  safeReason,
  randomPick
};
