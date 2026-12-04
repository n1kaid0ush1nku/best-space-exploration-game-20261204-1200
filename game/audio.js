// audio.js — all sound is synthesized with WebAudio: short blips and chirps,
// no audio files and no network. Created lazily on the first user gesture.

export function createAudio() {
  const audio = { ctx: null, enabled: true, lastThrust: 0 };

  function ensure() {
    if (!audio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio.ctx = new AC();
    }
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!audio.enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  audio.unlock = () => ensure();
  audio.toggle = () => { audio.enabled = !audio.enabled; return audio.enabled; };
  audio.scanStart = () => tone(520, 0.18, 'sine', 0.06, 780);
  audio.scanDone = () => { tone(660, 0.12, 'sine', 0.09); setTimeout(() => tone(990, 0.22, 'sine', 0.09), 110); };
  audio.harvestTick = () => tone(340, 0.07, 'triangle', 0.05);
  audio.sell = () => { tone(880, 0.1, 'triangle', 0.07); setTimeout(() => tone(1174, 0.16, 'triangle', 0.07), 90); };
  audio.alarm = () => tone(220, 0.25, 'square', 0.05, 160);
  audio.thud = () => tone(110, 0.2, 'sawtooth', 0.1, 60);
  audio.win = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.09), i * 140)); };
  audio.lose = () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.08), i * 160)); };

  // A soft engine note while thrusting, throttled so it never overlaps itself.
  audio.thrust = (now) => {
    if (!audio.enabled || now - audio.lastThrust < 0.16) return;
    audio.lastThrust = now;
    tone(90 + Math.random() * 30, 0.14, 'sawtooth', 0.02, 70);
  };

  return audio;
}
