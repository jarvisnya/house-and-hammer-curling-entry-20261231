// Synthesised sound only — no audio files, nothing fetched. M toggles mute.
let ctx = null, muted = false, sweepGain = null;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; if (sweepGain) sweepGain.gain.value = 0; return muted; }
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    const len = ctx.sampleRate * 1.2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7;
    sweepGain = ctx.createGain(); sweepGain.gain.value = 0;
    src.connect(bp).connect(sweepGain).connect(ctx.destination); src.start();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function unlockAudio() { ensure(); }
export function setSweep(on) {
  if (!ctx || !sweepGain) return;
  sweepGain.gain.setTargetAtTime(on && !muted ? 0.16 : 0, ctx.currentTime, 0.05);
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (muted || !ensure()) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sndThrow = () => tone(210, 0.25, 'triangle', 0.08, -90);
export const sndHit = (strength) => { tone(120 + Math.min(220, strength), 0.14, 'square', Math.min(0.2, 0.05 + strength / 900)); tone(2400, 0.05, 'sine', 0.05); };
export const sndScore = (good) => { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(good ? f : f * 0.75, 0.22, 'triangle', 0.1), i * 110)); };
export const sndClick = () => tone(660, 0.06, 'triangle', 0.06);
