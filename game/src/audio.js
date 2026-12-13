// Tiny WebAudio sounds, synthesized in code — no audio files, no network.
// Every sound is a short oscillator or filtered-noise burst.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  function noise(dur, vol, low) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 1200;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }
  return {
    setMuted(m) { muted = m; },
    click() { tone(660, 0.06, 'triangle', 0.08); },
    plop() { tone(320, 0.18, 'sine', 0.16, 90); noise(0.12, 0.1, 900); },
    bite() { tone(880, 0.09, 'square', 0.09); setTimeout(() => tone(1174, 0.12, 'square', 0.09), 90); },
    hook() { tone(520, 0.1, 'sawtooth', 0.1, 900); noise(0.15, 0.12, 2000); },
    reel() { tone(1400 + Math.random() * 300, 0.03, 'square', 0.03); },
    snap() { noise(0.2, 0.2, 3000); tone(180, 0.25, 'sawtooth', 0.1, 60); },
    catchFanfare() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 110));
    },
    coin() { tone(988, 0.08, 'sine', 0.1); setTimeout(() => tone(1318, 0.14, 'sine', 0.1), 80); },
    dayEnd() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.1), i * 160)); },
  };
}
