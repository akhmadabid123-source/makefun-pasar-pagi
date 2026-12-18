// audio.js — every sound is synthesized with WebAudio; the game ships
// no audio files and makes no network request. A coin clink for a sale,
// a dull thud for spoiled goods, a market bell at the end of a round.

let context = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) context = new AC();
  }
  if (context && context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "sine", gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export const sounds = {
  pick()  { tone(660, 0, 0.07, "triangle", 0.06); },
  place() { tone(330, 0, 0.09, "triangle", 0.1); tone(495, 0.04, 0.08, "triangle", 0.07); },
  deal()  { tone(520, 0, 0.05, "triangle", 0.04); },
  sale()  { [880, 1174, 1568].forEach((f, i) => tone(f, i * 0.07, 0.22, "sine", 0.12)); },
  spoil() { tone(160, 0, 0.25, "sawtooth", 0.07); tone(120, 0.08, 0.3, "sawtooth", 0.06); },
  bell()  { tone(1046, 0, 0.5, "sine", 0.1); tone(2093, 0, 0.3, "sine", 0.04); },
  rivalSale() { [587, 740].forEach((f, i) => tone(f, i * 0.08, 0.18, "triangle", 0.09)); },
  win()   { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.4, "triangle", 0.12)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.4, "triangle", 0.1)); },
};
