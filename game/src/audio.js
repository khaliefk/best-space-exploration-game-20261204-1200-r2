// Small procedural sounds. No audio files, nothing to download.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function playScan() { tone(880, 0.35, 'sine', 0.07, 240); }
export function playPing() { tone(1320, 0.18, 'sine', 0.06); }
export function playChart() { tone(523, 0.16, 'triangle', 0.09); setTimeout(() => tone(784, 0.2, 'triangle', 0.09), 90); setTimeout(() => tone(1046, 0.3, 'triangle', 0.09), 190); }
export function playHit() { tone(110, 0.25, 'sawtooth', 0.1, 55); }
export function playDock() { tone(392, 0.3, 'triangle', 0.09); setTimeout(() => tone(587, 0.4, 'triangle', 0.09), 120); }
export function playAlarm() { tone(660, 0.16, 'square', 0.05); setTimeout(() => tone(660, 0.16, 'square', 0.05), 200); }
