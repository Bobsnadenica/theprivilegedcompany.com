// Short, one-shot effects. No audio context or sample data until the first gesture.
export class Sound {
  enable(on) {
    if (!on) {
      if (this.bus) this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, .008);
      this.bus = null;
      return false;
    }
    try {
      if (!this.ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return false;
        const ctx = new Audio();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -16;
        limiter.knee.value = 8;
        limiter.ratio.value = 8;
        limiter.attack.value = .003;
        limiter.release.value = .16;
        const output = ctx.createGain();
        output.gain.value = .52;
        limiter.connect(output).connect(ctx.destination);

        const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.5), ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        this.ctx = ctx;
        this.noise = buffer;
        this.limiter = limiter;
      }
      if (!this.bus) {
        // Fresh bus keeps previously muted effects silent even after a rapid unmute.
        this.bus = this.ctx.createGain();
        this.bus.connect(this.limiter);
        this.last = Object.create(null);
        this.blasts = [];
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return true;
    } catch {
      this.bus = null; // Audio may be unavailable in an embedded browser.
      return false;
    }
  }

  play(name, power = 1) {
    const ctx = this.ctx;
    if (!this.bus || ctx.state === 'closed' || !Number.isFinite(power) || power <= 0) return;
    const now = ctx.currentTime;
    const gap = { shot: .042, blast: .055, crumble: .19, splash: .09, fuse: .055 }[name] ?? .025;
    if (now - this.last[name] < gap) return;
    if (name === 'blast') {
      this.blasts = this.blasts.filter(t => t > now);
      if (this.blasts.length >= 3) return;
      this.blasts.push(now + .88);
    }
    this.last[name] = now;
    const gain = Math.min(power, 1.35);
    const pitch = .93 + Math.random() * .14;

    // Filter sweeps shape the shared noise into impacts, moving air and water.
    const voice = (type, from, to, length, volume, delay = 0, attack = .003) => {
      const start = now + delay, end = start + length;
      const tone = type === 'sine' || type === 'triangle';
      const source = tone ? ctx.createOscillator() : ctx.createBufferSource();
      const sweep = tone ? source : ctx.createBiquadFilter();
      if (!tone) {
        source.buffer = this.noise;
        source.connect(sweep);
        sweep.Q.value = type === 'bandpass' ? 1.6 : .8;
      }
      sweep.type = type;
      sweep.frequency.setValueAtTime(from, start);
      sweep.frequency.exponentialRampToValueAtTime(to, end);
      const envelope = ctx.createGain();
      const peak = volume * gain;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(peak, start + attack);
      envelope.gain.exponentialRampToValueAtTime(peak * .002, end);
      envelope.gain.linearRampToValueAtTime(0, end + .005);
      sweep.connect(envelope).connect(this.bus);
      source.onended = () => {
        source.disconnect();
        if (!tone) sweep.disconnect();
        envelope.disconnect();
      };
      if (tone) source.start(start);
      else source.start(start, Math.random() * .2);
      source.stop(end + .006);
    };

    const rubble = (count, delay) => {
      for (let i = 0; i < count; i++) {
        const hz = 300 + Math.random() * 1400;
        voice('bandpass', hz, hz * .37, .1 + Math.random() * .12, .32 / (1 + i * .24), delay + i * .073 + Math.random() * .04);
      }
    };
    switch (name) {
      case 'strain':
        voice('triangle', 118, 29, 1.15, .31, 0, .13);
        voice('bandpass', 890, 120, .97, .35, 0, .06);
        voice('sine', 336, 135, .69, .08, .04, .1);
        voice('lowpass', 410, 88, 1.19, .81, .02, .08);
        rubble(6, .18);
        break;
      case 'cut':
        voice('sine', 620 * pitch, 350, .14, .064);
        voice('bandpass', 4300 * pitch, 1200, .115, .19);
        break;
      case 'breach':
        voice('triangle', 151, 34, .42, .41);
        voice('lowpass', 11400, 380, .31, .75);
        voice('bandpass', 1980, 3600, .09, .27, .33);
        voice('bandpass', 910, 290, .13, .32, .44);
        break;
      case 'lob':
        voice('sine', 310, 63, .28, .32);
        voice('lowpass', 1780, 400, .32, .46);
        break;
      case 'split':
        voice('highpass', 6800, 1660, .25, .26);
        for (let i=0;i<5;i++) voice('sine', 1320 * Math.pow(.86,i), 251, .45, .05, i*.02);
        break;
      case 'lock':
        for(const t of [0,.45,.82,1.11,1.32,1.46,1.55]) voice('sine', 540+t*360, 470+t*320, .116, .14, t);
        voice('bandpass', 290, 6500, 1.57, .2, 0, 1.15);
        break;
      case 'lance':
        voice('sine', 1500, 46, .71, .17);
        voice('triangle', 174, 28, 1.5, .47);
        voice('bandpass', 4700, 130, 1.06, .55);
        break;
      case 'select':
        voice('sine', 680, 960, .085, .11);
        voice('bandpass', 2400, 900, .045, .12);
        break;
      case 'rocket':
        voice('triangle', 175, 46, .22, .21);
        voice('lowpass', 4600, 320, .48, .48, 0, .018);
        voice('bandpass', 420, 3250, .45, .29, .02, .12);
        break;
      case 'shot':
        voice('lowpass', 6900 * pitch, 620, .092, .32);
        voice('triangle', 225 * pitch, 58, .12, .17);
        voice('bandpass', 2450 * pitch, 1650, .05, .2, .043);
        break;
      case 'place':
        voice('sine', 220, 92, .16, .2);
        voice('bandpass', 1400, 550, .09, .3);
        break;
      case 'fuse':
        voice('sine', 1090, 1050, .092, .11);
        voice('highpass', 5600, 3100, .16, .075);
        break;
      case 'meteor':
        voice('sine', 1030, 84, .72, .11, 0, .18);
        voice('lowpass', 560, 4500, .82, .44, 0, .41);
        voice('triangle', 124, 36, .75, .24, .08, .35);
        break;
      case 'vortex':
        voice('bandpass', 140, 4700, 1.08, .55, 0, .51);
        voice('sine', 55, 620, 1.1, .17, 0, .54);
        voice('triangle', 83, 934, 1.1, .08, 0, .54);
        voice('sine', 190, 33, .39, .24, .75);
        break;
      case 'blast':
        voice('lowpass', 6800, 280, .25, .6);
        voice('sine', 134 * pitch, 30, .58, .39);
        voice('lowpass', 1020 * pitch, 100, .87, .83, .016, .036);
        rubble(5, .08);
        break;
      case 'crumble':
        voice('lowpass', 480, 120, .97, .72, 0, .13);
        rubble(8, 0);
        break;
      case 'splash':
        voice('bandpass', 580, 2800, .56, .42, 0, .075);
        voice('highpass', 3500, 1300, .61, .095, .04, .08);
        for (let i = 0; i < 3; i++) {
          const note = 210 + Math.random() * 250;
          voice('sine', note, note * 2.8, .14, .065, i * .085);
        }
        break;
      case 'clear':
        [523.25, 659.25, 784, 1046.5].forEach((note, i) => {
          voice('sine', note, note, i === 3 ? .85 : .53, .16, i * .105, .012);
          voice('sine', note * 2.01, note * 2, .28, .04, i * .105);
        });
        break;
    }
  }
}
