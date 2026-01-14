const KEY = 'rc_device_id_v1';

function randomId() {
  return (
    crypto.getRandomValues(new Uint32Array(4)).join('-') +
    '-' +
    Math.random().toString(16).slice(2)
  );
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return '';
  const existing = window.localStorage.getItem(KEY);
  if (existing && existing.length >= 8) return existing;
  const id = randomId();
  window.localStorage.setItem(KEY, id);
  return id;
}
