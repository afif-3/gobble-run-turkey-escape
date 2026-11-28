// audio.js — every sound in Gobble Run is synthesized live with WebAudio oscillators and
// noise buffers: no audio files, no samples, nothing downloaded. A tiny SFX kit (jump, flap,
// corn, thud, whoosh, sting, fanfare) plus a gentle plucked-string barnyard loop that starts
// on the first user gesture, as browser autoplay rules require.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.nextNoteAt = 0;
    this.step = 0;
  }

  // Must be called from a click or key handler at least once.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startMusic();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.03);
    }
  }

  tone({ freq = 440, freqEnd = null, dur = 0.15, type = 'sine', vol = 0.3, delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.2, vol = 0.25, delay = 0, low = 400, high = 2400 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(high, t0);
    filter.frequency.exponentialRampToValueAtTime(low, t0 + dur);
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  jump() {
    this.tone({ freq: 320, freqEnd: 660, dur: 0.16, type: 'triangle', vol: 0.25 });
  }

  flap() {
    this.noise({ dur: 0.14, vol: 0.16, low: 500, high: 1800 });
    this.tone({ freq: 240, freqEnd: 420, dur: 0.12, type: 'triangle', vol: 0.12 });
  }

  corn() {
    this.tone({ freq: 880, dur: 0.07, type: 'square', vol: 0.12 });
    this.tone({ freq: 1318, dur: 0.12, type: 'square', vol: 0.12, delay: 0.06 });
  }

  golden() {
    for (let i = 0; i < 4; i++) {
      this.tone({ freq: 660 * Math.pow(1.335, i), dur: 0.14, type: 'triangle', vol: 0.16, delay: i * 0.07 });
    }
  }

  thud() {
    this.noise({ dur: 0.25, vol: 0.4, low: 120, high: 900 });
    this.tone({ freq: 160, freqEnd: 55, dur: 0.3, type: 'sine', vol: 0.45 });
  }

  splash() {
    this.noise({ dur: 0.35, vol: 0.3, low: 300, high: 1600 });
  }

  whoosh() {
    this.noise({ dur: 0.18, vol: 0.2, low: 900, high: 3200 });
  }

  gobble() {
    // A wobbly little gobble: rapid pitch wobble on a sawtooth, unmistakably turkey-ish.
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, t0);
    lfo.frequency.value = 26;
    lfoGain.gain.value = 70;
    lfo.connect(lfoGain).connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.04);
    gain.gain.setValueAtTime(0.14, t0 + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + 0.5);
    lfo.stop(t0 + 0.5);
  }

  sting() {
    // Caught! A descending dinner-bell of doom.
    const notes = [392, 370, 349, 311];
    notes.forEach((f, i) => this.tone({ freq: f, dur: 0.34, type: 'triangle', vol: 0.25, delay: i * 0.17 }));
    this.noise({ dur: 0.5, vol: 0.12, low: 200, high: 700, delay: 0.1 });
  }

  fanfare() {
    // Escaped! A rising major arpeggio with a sparkle on top.
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    notes.forEach((f, i) => this.tone({ freq: f, dur: 0.22, type: 'triangle', vol: 0.22, delay: i * 0.11 }));
    this.tone({ freq: 1568, dur: 0.5, type: 'sine', vol: 0.14, delay: notes.length * 0.11 });
  }

  // A slow, cheerful pluck pattern in C major pentatonic over a soft bass pulse. Scheduled
  // a few notes ahead on a timer; deliberately quiet under the SFX.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const melody = [262, 330, 392, 330, 440, 392, 330, 294, 262, 330, 392, 523, 440, 392, 330, 294];
    const bass = [131, 98, 110, 98];
    this.nextNoteAt = this.ctx.currentTime + 0.1;
    this.step = 0;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted) return;
      while (this.nextNoteAt < this.ctx.currentTime + 0.35) {
        const delay = Math.max(0, this.nextNoteAt - this.ctx.currentTime);
        const idx = this.step % melody.length;
        this.tone({ freq: melody[idx], dur: 0.24, type: 'triangle', vol: 0.055, delay });
        if (this.step % 4 === 0) {
          this.tone({ freq: bass[(this.step / 4) % bass.length], dur: 0.5, type: 'sine', vol: 0.07, delay });
        }
        this.nextNoteAt += 0.21;
        this.step++;
      }
    }, 120);
  }
}
