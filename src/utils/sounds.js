// Sounds of the 3D world. All are made in the browser, so there is nothing to download.

const STORAGE_KEY = 'sound';
const some = (low, high) => low + Math.random() * (high - low);

export function soundWanted() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function keepSound(on) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Storage can be blocked. The choice still holds for this visit.
  }
}

/** Call this from a click: browsers only let a page make sound after one. */
export function createSounds() {
  const context = new AudioContext();
  const all = context.createGain();
  all.gain.value = 0;
  all.connect(context.destination);

  const static2s = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  static2s.getChannelData(0).forEach((_, i, data) => { data[i] = Math.random() * 2 - 1; });

  /** One note. `to` is where its pitch slides. */
  function tone(pitch, after, length, { to = pitch, type = 'sine', loud = 0.1 } = {}) {
    const start = context.currentTime + after;
    const wave = context.createOscillator();
    const gain = context.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(pitch, start);
    wave.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + Math.min(0.02, length * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    wave.connect(gain).connect(all);
    wave.start(start);
    wave.stop(start + length + 0.02);
  }

  /** A burst of static through a filter: taps, hisses, thunder. */
  function hiss(after, length, { pitch = 1500, to = pitch, sharp = 1, type = 'bandpass', loud = 0.12 } = {}) {
    const start = context.currentTime + after;
    const source = context.createBufferSource();
    source.buffer = static2s;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = sharp;
    filter.frequency.setValueAtTime(pitch, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + Math.min(0.03, length * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter).connect(gain).connect(all);
    source.start(start, Math.random());
    source.stop(start + length + 0.05);
  }

  /** Static that goes on. Returns the knob for how loud it is. */
  function bed(type, pitch, sharp) {
    const source = context.createBufferSource();
    source.buffer = static2s;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(all);
    source.start();
    return { gain: gain.gain, pitch: filter.frequency };
  }
  const wind = bed('bandpass', 380, 0.7);
  const rain = bed('highpass', 1400, 0.3);

  const times = (count, make) => Array.from({ length: count }, (_, i) => make(i));
  /** What each island sounds like when it is clicked. */
  const ISLANDS = {
    wehire: () => times(9, (i) => hiss(i * 0.1 + some(0, 0.05), 0.04, { pitch: some(1800, 3200), sharp: 3, loud: 0.16 })), // Typing
    'field-assist': () => times(14, (i) => hiss(i * (0.2 - i * 0.009), 0.09, { pitch: 170 + i * 9, loud: 0.3 })), // Propeller
    aura: () => [660, 880, 590, 1180].forEach((pitch, i) => tone(pitch, i * 0.11, 0.1, { to: pitch * 1.25, type: 'square', loud: 0.035 })), // Robots
    stepwise: () => [262, 330, 392, 523, 659].forEach((pitch, i) => tone(pitch, i * 0.13, 0.5, { type: 'triangle', loud: 0.12 })), // Bars in order
    'tas-shooting': () => { hiss(0, 0.16, { pitch: 900, to: 200, loud: 0.3 }); tone(1900, 0.16, 0.9, { to: 1860, loud: 0.07 }); tone(2870, 0.16, 0.6, { loud: 0.03 }); }, // Target hit
    visionary: () => [220, 277, 330, 440].forEach((pitch, i) => tone(pitch, i * 0.09, 1.8, { loud: 0.05 })), // Calm chord
    'repair-guide': () => times(8, (i) => hiss(i * 0.085, 0.03, { pitch: 2600, sharp: 6, loud: 0.35 })), // Ratchet
    'quick-drop': () => { hiss(0, 0.7, { pitch: 300, to: 2600, loud: 0.22 }); tone(520, 0.68, 0.16, { to: 260, loud: 0.12 }); }, // Tube post
    next: () => times(3, (i) => { hiss(i * 0.34, 0.07, { pitch: 1100, loud: 0.35 }); tone(210, i * 0.34, 0.1, { to: 120, type: 'triangle', loud: 0.16 }); }), // Hammer
    'spatial-grid': () => hiss(0, 1.3, { pitch: 3200, to: 1500, sharp: 0.6, loud: 0.14 }), // Steam
    freelance: () => times(6, (i) => hiss(i * 0.17, 0.12, { pitch: some(2200, 3600), sharp: 2, loud: 0.1 })), // Chalk
    indium: () => { tone(62, 0, 1.5, { to: 190, type: 'sawtooth', loud: 0.1 }); tone(93, 0, 1.5, { to: 284, type: 'sawtooth', loud: 0.05 }); }, // Engine
    golive: () => [523, 659, 784, 1047, 784, 1047].forEach((pitch, i) => tone(pitch, i * 0.085, 0.09, { type: 'square', loud: 0.045 })), // Arcade
    'colour-moon': () => times(7, (i) => hiss(0.06 * i + i * i * 0.012, 0.035, { pitch: some(1200, 1900), sharp: 5, loud: 0.3 })), // Dice
    contact: () => times(2, (k) => times(12, (i) => tone(i % 2 ? 1180 : 950, k * 0.95 + i * 0.045, 0.06, { type: 'triangle', loud: 0.09 }))), // Telephone
  };

  let look = null;
  let foot = 0;
  const clock = setInterval(() => {
    if (!look || context.state !== 'running' || document.hidden) return;
    const now = context.currentTime;
    wind.gain.setTargetAtTime((0.025 + look.wind * 0.11) * some(0.6, 1.35), now, 1.6);
    wind.pitch.setTargetAtTime(280 + look.wind * 420 * some(0.7, 1.3), now, 1.8);
    rain.gain.setTargetAtTime(look.rain * 0.05, now, 1);
    if (look.rain > 0.2 || look.snow > 0.2) return;
    if (look.day && Math.random() < 0.3) {
      const pitch = some(2300, 3900);
      times(Math.ceil(some(1, 4)), (i) => tone(pitch * some(0.94, 1.06), i * 0.13, 0.09, { to: pitch * some(0.72, 1.3), loud: 0.022 }));
    }
    if (!look.day && Math.random() < 0.55) times(4, (i) => tone(4350, i * 0.055, 0.035, { loud: 0.012 }));
  }, 1100);

  return {
    setLook(next) { look = next; },
    setOn(on) {
      if (on) context.resume();
      all.gain.setTargetAtTime(on ? 0.9 : 0, context.currentTime, 0.15);
    },
    island: (id) => ISLANDS[id]?.(),
    step() {
      foot += 1;
      hiss(0, 0.07, { pitch: foot % 2 ? 420 : 500, sharp: 0.9, loud: 0.09 });
    },
    thunder() {
      hiss(0.5, 2.6, { type: 'lowpass', pitch: 260, to: 60, sharp: 0.3, loud: 0.55 });
      hiss(1.1, 1.8, { type: 'lowpass', pitch: 160, to: 50, sharp: 0.3, loud: 0.4 });
    },
    dispose() {
      clearInterval(clock);
      context.close();
    },
  };
}
