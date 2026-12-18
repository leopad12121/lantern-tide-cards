// Lantern Tide — tiny WebAudio synth: soft plucks and thuds, no audio files.
// Created lazily on the first user gesture so browsers never block it.

let ctx = null;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  playCard(suit) {
    if (suit === 'flame') tone(520, 0.16, 'triangle', 0.09, 880);
    else if (suit === 'tide') tone(330, 0.22, 'sine', 0.09, 220);
    else tone(440, 0.2, 'sine', 0.07, 660);
  },
  combo() { tone(784, 0.14, 'triangle', 0.08); setTimeout(() => tone(1047, 0.2, 'triangle', 0.08), 80); },
  hurt() { tone(140, 0.28, 'sawtooth', 0.06, 70); },
  block() { tone(210, 0.14, 'square', 0.035, 160); },
  heal() { tone(587, 0.3, 'sine', 0.06, 880); },
  deal() { tone(700, 0.06, 'triangle', 0.03, 500); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.09), i * 130)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'sine', 0.08), i * 160)); },
};
