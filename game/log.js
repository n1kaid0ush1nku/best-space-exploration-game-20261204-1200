// log.js — the ship's log: timestamped entries the crew (and the player) reads back.

export function createLog() {
  return { entries: [] };
}

export function addLogEntry(log, text, kind, clockSeconds) {
  const total = Math.max(0, Math.floor(clockSeconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  log.entries.push({ t: `T+${mm}:${ss}`, text, kind: kind || '' });
  if (log.entries.length > 40) log.entries.shift();
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `T+${mm}:${ss}`;
}
