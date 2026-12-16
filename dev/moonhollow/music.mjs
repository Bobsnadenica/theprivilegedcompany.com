// Lantern Walk · 6/8. Each voicing is a bowed bass and four strings, low to high.
const chords = {
  D: [50, 57, 62, 66, 69],
  'A/C#': [49, 57, 61, 64, 71],
  Bm: [47, 54, 59, 62, 66],
  'F#m7': [42, 54, 57, 61, 64],
  G: [43, 50, 59, 62, 66],
  'D/F#': [42, 57, 62, 64, 69],
  Em: [40, 55, 59, 62, 66],
  A: [45, 52, 57, 61, 64],
  'D7/C': [48, 57, 62, 66, 69],
  'G/B': [47, 55, 59, 62, 67],
  'Gm/Bb': [46, 55, 58, 62, 64],
  'D/A': [45, 54, 57, 62, 66],
  'F#sus': [42, 54, 59, 61, 66],
  'F#': [42, 54, 58, 61, 66],
};

// One chord per bar. Flute phrases use [eighth-note offset, MIDI pitch, length].
const village = [
  ['D', [1, 66, 1.8], [3, 69, 2.7]],
  ['A/C#', [0, 71, 1], [1, 69, 1.7], [3, 64, 2.5]],
  ['Bm', [0, 66, 4]],
  ['F#m7', [4, 61, 1], [5, 64, 1]],
  ['G', [0, 67, 2.8], [3, 66, 1.8], [5, 64, 1]],
  ['D/F#', [0, 62, 4.5]],
  ['Em', [2, 59, 1], [3, 62, 2.5]],
  ['A', [0, 64, 3.8]],
  ['D', [1, 66, 1.8], [3, 69, 2], [5, 73, 1]],
  ['D7/C', [0, 74, 4.5]],
  ['G/B', [0, 71, 2.7], [3, 69, 1], [4, 67, 1.8]],
  ['Gm/Bb', [0, 64, 4]],
  ['D/A', [0, 66, 2], [2, 64, 1], [3, 62, 2.8]],
  ['Em', [0, 59, 3], [4, 62, 1.8]],
  ['A', [0, 64, 2.7], [3, 61, 1.5]],
  ['D', [0, 62, 4.5]],
];
const twilight = [
  ['Bm', [1, 66, 1.8], [3, 62, 2.9]],
  ['G', [0, 59, 4]],
  ['Em'],
  ['F#m7', [3, 61, 1.8], [5, 64, 1]],
  ['Bm', [0, 66, 4]],
  ['D/A', [1, 69, 2], [3, 66, 2.8]],
  ['Em', [0, 64, 4.8]],
  ['F#sus'],
  ['Bm', [1, 66, 1.8], [3, 71, 2.9]],
  ['G', [0, 69, 2], [2, 67, 1], [3, 66, 2.6]],
  ['Em', [0, 64, 4]],
  ['A'],
  ['G', [0, 62, 3], [4, 59, 1.8]],
  ['Em', [0, 55, 3.8]],
  ['F#sus', [2, 59, 3.8]],
  ['F#', [0, 58, 3.5]],
];

// Each number selects one of the four strings. Zero leaves an eighth rest.
const sunlight = [
  [1, 2, 3, 4, 0, 2],
  [1, 0, 2, 4, 3],
  [1, 2, 0, 3, 4, 2],
  [1, 0, 2, 3],
];
const moonlight = [
  [1, 0, 2, 3, 0, 2],
  [1, 0, 3, 4],
];
const pulse = [[1, 2, 0, 1, 3]];
const timing = [0, 0.014, 0.008, 0, 0.021, 0.012];
const accents = [1, 0.67, 0.61, 0.88, 0.65, 0.57];
const parts = {
  home: { music: village, patterns: sunlight, step: 0.36, level: 0.026 },
  lobby: { music: village, patterns: sunlight, step: 0.36, level: 0.021 },
  day: { music: village, patterns: sunlight, step: 0.36, level: 0.017 },
  night: { music: twilight, patterns: moonlight, step: 0.396, level: 0.019 },
  vote: { music: twilight, patterns: pulse, step: 0.34, level: 0.012, entry: 8 },
  end: { music: village, patterns: sunlight, step: 0.38, level: 0.023, entry: 12 },
};

// Short, diffuse stereo reflections. The first 24 ms stay clear for the plucks.
function makeRoom(context, input, output) {
  const rate = context.sampleRate;
  const impulse = context.createBuffer(2, Math.floor(rate * 1.5), rate);
  const level = 0.24 * Math.sqrt(30 / rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = Math.ceil(0.024 * rate); i < data.length; i++) {
      data[i] = (2 * Math.random() - 1) * level * Math.exp(-5 * (i / rate - 0.024));
    }
  }
  const room = context.createConvolver();
  room.normalize = false;
  room.buffer = impulse;
  input.connect(room);
  room.connect(output);
}

export function createScore(context) {
  const input = context.createGain();
  const master = context.createGain();
  input.connect(master);
  makeRoom(context, input, master);
  master.connect(context.destination);
  const wave = (...partials) =>
    context.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]));
  const bass = wave(1, 0.49, 0.31, 0.12, 0.14, 0.065, 0.04, 0.04);
  const string = wave(1, 0.46, 0.17, 0.09, 0.04, 0.055, 0.025);
  const flute = wave(1, 0.1, 0.14, 0.025, 0.022);
  const voices = new Set();

  function play(instrument, note, start, duration, level) {
    const voice = context.createOscillator();
    const envelope = context.createGain();
    const gain = envelope.gain;
    const hz = 440 * 2 ** ((note - 69) / 12);
    const end = start + duration;
    voice.setPeriodicWave(instrument);
    voice.frequency.value = hz;
    gain.setValueAtTime(0, start);
    if (instrument === string) {
      // The bright upper partials die away first on a plucked string.
      const filter = context.createBiquadFilter();
      filter.Q.value = -3;
      filter.frequency.setValueAtTime(hz * 7, start);
      filter.frequency.exponentialRampToValueAtTime(hz * 1.6, start + 0.45);
      voice.connect(filter);
      filter.connect(envelope);
      gain.linearRampToValueAtTime(level, start + 0.012);
      gain.exponentialRampToValueAtTime(level * 0.52, start + 0.16);
      gain.exponentialRampToValueAtTime(0.00001, end);
    } else {
      voice.connect(envelope);
      const bow = instrument === bass;
      const pitch = new Float32Array(Math.ceil(duration * 48));
      for (let i = 0; i < pitch.length; i++) {
        const t = i / 48;
        pitch[i] = bow
          ? 2 * Math.sin(7 * t)
          : -11 * Math.exp(-25 * t) + 4 * Math.min(1, t * 3) * Math.sin(30 * t);
      }
      voice.detune.setValueCurveAtTime(pitch, start, duration);
      gain.linearRampToValueAtTime(level, start + (bow ? 0.42 : 0.11));
      gain.linearRampToValueAtTime(level * 0.73, end - (bow ? 0.5 : 0.16));
    }
    gain.linearRampToValueAtTime(0, end + 0.09);
    envelope.connect(input);
    voices.add(voice);
    voice.onended = () => voices.delete(voice);
    voice.start(start);
    voice.stop(end + 0.1);
  }

  let part = parts.home,
    bar = 0,
    next = 0,
    timer,
    stopping;

  function playBar() {
    const { music, patterns, step, level } = part;
    const [chord, ...phrase] = music[bar % music.length];
    const notes = chords[chord];
    play(bass, notes[0], next, 6.4 * step, 0.031);
    patterns[bar % patterns.length].forEach((key, i) => {
      if (key) play(string, notes[key], next + i * step + timing[i], 2.45, 0.031 * accents[i]);
    });
    // Let the strings take every other verse to leave space for conversation.
    if (bar < music.length) {
      for (const [offset, note, length] of phrase) {
        play(flute, note, next + offset * step, length * step, length <= 1 ? 0.76 * level : level);
      }
    }
    bar = (bar + 1) % (music.length * 2);
    next += 6 * step;
  }

  function schedule() {
    clearTimeout(timer);
    if (stopping || context.state !== 'running') return;
    // Keep time on the audio clock across suspension. Skip missed time after a stall.
    const now = context.currentTime;
    if (next < now + 0.03) next = now + 0.06;
    if (next <= now + 0.25) playBar();
    timer = setTimeout(schedule, Math.max(50, (next - context.currentTime - 0.2) * 1000));
  }
  context.addEventListener('statechange', schedule);
  timer = setTimeout(schedule, 0);

  return {
    setPhase(value) {
      const target = parts[value];
      if (!target?.music || target === part) return;
      if (target.music !== part.music || target.entry || part.entry) bar = target.entry || 0;
      part = target;
    },
    stop() {
      if (stopping) return stopping;
      clearTimeout(timer);
      context.removeEventListener('statechange', schedule);
      const running = context.state === 'running';
      if (running) master.gain.setTargetAtTime(0, context.currentTime, 0.012);
      stopping = new Promise((resolve) => {
        setTimeout(
          () => {
            for (const voice of voices) voice.stop();
            voices.clear();
            input.disconnect();
            master.disconnect();
            resolve();
          },
          running ? 85 : 0,
        );
      });
      return stopping;
    },
  };
}
