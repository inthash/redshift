// REDSHIFT // Adaptive Web Audio Darksynth Engine & Foley Workstation
// 6 original multi-section darksynth tracks with live slow-mo filter & pitch dilation
(function (RZ) {
  'use strict';

  const NOTE_BASE = {
    C: 0, Cs: 1, Db: 1, D: 2, Ds: 3, Eb: 3, E: 4, F: 5,
    Fs: 6, Gb: 6, G: 7, Gs: 8, Ab: 8, A: 9, As: 10, Bb: 10, B: 11
  };

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function n(str) {
    if (str == null || str === '-' || str === '.') return null;
    if (typeof str === 'number') return str;
    const match = /^([A-G][sb]?)(-?\d)$/.exec(str);
    if (!match) return null;
    return 12 * (parseInt(match[2], 10) + 1) + NOTE_BASE[match[1]];
  }

  // Hand-composed darksynth / noir tracks (16-step patterns, A & B sections!)
  const TRACKS = {
    rain: {
      id: 'rain',
      title: 'RAIN & CHROME',
      subtitle: 'TITLE / APT 4B — AMBIENT NOIR',
      bpm: 84,
      swing: 0.04,
      filterBase: 2600,
      chords: [
        ['D3', 'F3', 'A3', 'C4', 'E4'],
        ['Bb2', 'D3', 'F3', 'A3', 'D4'],
        ['G2', 'Bb2', 'D3', 'F3', 'A3'],
        ['A2', 'Cs3', 'E3', 'G3', 'C4']
      ],
      bassA: ['D2', '-', '-', '-', '-', '-', 'D2', '-', 'Bb1', '-', '-', '-', '-', '-', 'A1', '-'],
      bassB: ['D2', '-', '-', 'D2', '-', '-', 'F2', '-', 'Bb1', '-', '-', 'G1', '-', '-', 'A1', '-'],
      kick:  [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hat:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      arpA:  ['A4', '-', 'E5', '-', 'F5', '-', '-', '-', 'D5', '-', 'A4', '-', 'C5', '-', '-', '-'],
      arpB:  ['F5', '-', 'E5', '-', 'D5', '-', 'A4', '-', 'G4', '-', 'Bb4', '-', 'A4', '-', '-', '-'],
      leadA: ['-', '-', '-', '-', 'E5', '-', '-', '-', 'D5', '-', '-', '-', 'C5', '-', 'A4', '-'],
      leadB: ['F5', '-', '-', 'E5', 'D5', '-', '-', '-', 'A4', '-', 'C5', '-', 'D5', '-', '-', '-'],
      style: 'ambient'
    },

    nightline: {
      id: 'nightline',
      title: 'NIGHTLINE',
      subtitle: 'TAPE 01 — NEON TRANSIT',
      bpm: 118,
      swing: 0.0,
      filterBase: 14500,
      chords: [
        ['F2', 'Ab2', 'C3', 'Eb3'],
        ['Db2', 'F2', 'Ab2', 'C3'],
        ['Eb2', 'G2', 'Bb2', 'D3'],
        ['C2', 'E2', 'G2', 'Bb2']
      ],
      bassA: ['F1', 'F2', 'F1', 'F2', 'F1', 'F2', 'F1', 'F2', 'Db1', 'Db2', 'Db1', 'Db2', 'Eb1', 'Eb2', 'C1', 'C2'],
      bassB: ['F1', 'F2', 'F1', 'Ab1', 'F1', 'F2', 'C2', 'F1', 'Db1', 'Db2', 'Eb1', 'Eb2', 'C1', 'C2', 'G1', 'C2'],
      kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      arpA:  ['F4', 'Ab4', 'C5', 'Ab4', 'F4', 'Ab4', 'Eb5', 'C5', 'Db4', 'F4', 'Ab4', 'F4', 'Eb4', 'G4', 'Bb4', 'C5'],
      arpB:  ['C5', 'Ab4', 'F4', 'C5', 'Eb5', 'C5', 'Ab4', 'F4', 'Db5', 'Ab4', 'F4', 'Db5', 'G4', 'Bb4', 'C5', 'E5'],
      leadA: ['C5', '-', '-', 'Ab4', 'Bb4', '-', 'C5', '-', 'Eb5', '-', '-', 'Db5', 'C5', '-', 'G4', '-'],
      leadB: ['F5', '-', 'Eb5', 'C5', 'Ab4', '-', 'C5', '-', 'Db5', '-', 'C5', 'Bb4', 'G4', '-', 'C5', '-'],
      style: 'darksynth'
    },

    arcade: {
      id: 'arcade',
      title: 'GLASS FEVER',
      subtitle: 'TAPE 02 — GLASS ARCADE',
      bpm: 126,
      swing: 0.02,
      filterBase: 16000,
      chords: [
        ['A2', 'C3', 'E3', 'G3'],
        ['F2', 'A2', 'C3', 'E3'],
        ['G2', 'B2', 'D3', 'F3'],
        ['E2', 'Gs2', 'B2', 'D3']
      ],
      bassA: ['A1', 'A1', 'A2', 'A1', 'A1', 'A2', 'G1', 'A1', 'F1', 'F2', 'F1', 'F2', 'G1', 'G2', 'E1', 'E2'],
      bassB: ['A1', 'C2', 'E2', 'A2', 'F1', 'A1', 'C2', 'F2', 'G1', 'B1', 'D2', 'G2', 'E1', 'Gs1', 'B1', 'E2'],
      kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1],
      snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0],
      hat:   [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
      arpA:  ['A4', 'C5', 'E5', 'G5', 'E5', 'C5', 'A4', 'E5', 'F4', 'A4', 'C5', 'E5', 'G4', 'B4', 'D5', 'B4'],
      arpB:  ['A5', 'E5', 'C5', 'G5', 'F5', 'C5', 'A4', 'E5', 'G5', 'D5', 'B4', 'F5', 'E5', 'Gs4', 'B4', 'D5'],
      leadA: ['E5', '-', 'G5', 'A5', '-', 'G5', 'E5', 'C5', 'D5', '-', 'E5', 'F5', 'E5', '-', 'B4', '-'],
      leadB: ['A5', '-', 'G5', 'E5', 'F5', '-', 'E5', 'C5', 'G5', '-', 'F5', 'D5', 'E5', 'Gs5', 'B5', '-'],
      style: 'arcade'
    },

    redward: {
      id: 'redward',
      title: 'RED WARD',
      subtitle: 'TAPE 03 — COLD STORAGE / ROUX',
      bpm: 136,
      swing: 0.0,
      filterBase: 17000,
      chords: [
        ['D2', 'F2', 'A2', 'D3'],
        ['Bb1', 'D2', 'F2', 'A2'],
        ['C2', 'E2', 'G2', 'C3'],
        ['A1', 'Cs2', 'E2', 'G2']
      ],
      bassA: ['D1', 'D1', 'D2', 'D1', 'D1', 'D1', 'D2', 'F1', 'Bb0', 'Bb1', 'Bb0', 'C1', 'C2', 'C1', 'A0', 'A1'],
      bassB: ['D1', 'D2', 'D1', 'F2', 'D1', 'D2', 'E2', 'D1', 'Bb0', 'Bb1', 'C1', 'C2', 'A0', 'Cs2', 'E2', 'A1'],
      kick:  [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      arpA:  ['D4', 'F4', 'A4', 'D5', 'F4', 'A4', 'D5', 'A4', 'Bb3', 'D4', 'F4', 'Bb4', 'A3', 'Cs4', 'E4', 'G4'],
      arpB:  ['D5', 'A4', 'F4', 'D4', 'Eb5', 'D5', 'A4', 'F4', 'F5', 'D5', 'C5', 'G4', 'E5', 'Cs5', 'A4', 'G4'],
      leadA: ['A5', '-', 'F5', 'D5', '-', 'Eb5', 'D5', '-', 'Bb4', '-', 'C5', 'D5', 'Cs5', '-', 'A4', '-'],
      leadB: ['D6', '-', 'A5', 'F5', 'G5', '-', 'F5', 'D5', 'Bb5', '-', 'G5', 'F5', 'E5', 'Cs5', 'A4', '-'],
      style: 'industrial'
    },

    orchid: {
      id: 'orchid',
      title: 'ORCHID STORM',
      subtitle: 'TAPE 04 — CONSERVATORY ROOF',
      bpm: 124,
      swing: 0.0,
      filterBase: 14000,
      chords: [
        ['C3', 'Eb3', 'G3', 'Bb3'],
        ['Ab2', 'C3', 'Eb3', 'G3'],
        ['Eb3', 'G3', 'Bb3', 'D4'],
        ['G2', 'B2', 'D3', 'F3']
      ],
      bassA: ['C2', '-', 'C2', 'G1', 'C2', '-', 'Eb2', 'G1', 'Ab1', '-', 'Ab1', 'Eb2', 'G1', '-', 'G1', 'B1'],
      bassB: ['C2', 'C3', 'C2', 'Eb2', 'Ab1', 'Ab2', 'Ab1', 'C2', 'Eb2', 'Eb3', 'Bb1', 'Eb2', 'G1', 'B1', 'D2', 'G2'],
      kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
      hat:   [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
      arpA:  ['C5', 'Eb5', 'G5', 'Bb5', 'G5', 'Eb5', 'C5', 'G5', 'Ab4', 'C5', 'Eb5', 'G5', 'G4', 'B4', 'D5', 'F5'],
      arpB:  ['G5', 'Eb5', 'C5', 'D5', 'Eb5', 'C5', 'Ab4', 'C5', 'Bb5', 'G5', 'Eb5', 'G5', 'F5', 'D5', 'B4', 'G4'],
      leadA: ['G5', '-', '-', 'F5', 'Eb5', '-', 'D5', 'C5', 'Ab4', '-', '-', 'C5', 'D5', '-', 'B4', '-'],
      leadB: ['C6', '-', 'Bb5', 'G5', 'Ab5', '-', 'G5', 'Eb5', 'G5', '-', 'F5', 'Eb5', 'D5', '-', 'G4', '-'],
      style: 'anthem'
    },

    zerohour: {
      id: 'zerohour',
      title: 'ZERO HOUR',
      subtitle: 'TAPE 05 — DR. MERCER',
      bpm: 144,
      swing: 0.0,
      filterBase: 18000,
      chords: [
        ['E2', 'G2', 'B2', 'E3'],
        ['C2', 'E2', 'G2', 'B2'],
        ['D2', 'Fs2', 'A2', 'D3'],
        ['B1', 'Ds2', 'Fs2', 'A2']
      ],
      bassA: ['E1', 'E2', 'E1', 'E2', 'G1', 'E1', 'E2', 'E1', 'C1', 'C2', 'D1', 'D2', 'B0', 'B1', 'Ds1', 'B1'],
      bassB: ['E1', 'E2', 'G1', 'A1', 'E1', 'B1', 'G1', 'E2', 'C1', 'G1', 'D1', 'A1', 'B0', 'Fs1', 'B1', 'Ds2'],
      kick:  [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      arpA:  ['E4', 'G4', 'B4', 'E5', 'B4', 'G4', 'Fs5', 'E5', 'C4', 'E4', 'G4', 'C5', 'B3', 'Ds4', 'Fs4', 'B4'],
      arpB:  ['E5', 'B4', 'G4', 'E5', 'G5', 'Fs5', 'E5', 'B4', 'C5', 'G5', 'D5', 'A5', 'B5', 'Fs5', 'Ds5', 'B4'],
      leadA: ['B5', '-', 'G5', 'E5', 'Fs5', '-', 'G5', 'A5', 'G5', '-', 'E5', 'D5', 'Ds5', '-', 'B4', '-'],
      leadB: ['E6', '-', 'D6', 'B5', 'C6', '-', 'B5', 'G5', 'A5', '-', 'Fs5', 'D5', 'Fs5', 'Ds5', 'B4', '-'],
      style: 'finale'
    }
  };

  RZ.TRACK_LIST = Object.values(TRACKS);

  function makeDistortionCurve(amount) {
    const k = amount;
    const samples = 1024;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function makeImpulse(ctx, duration, decay) {
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function makeNoiseBuffer(ctx, seconds = 2) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.ready = false;
      this.muted = RZ.save.muted || false;
      this.currentTrackId = null;
      this.playing = false;
      this.step = 0;
      this.bar = 0;
      this.nextStepTime = 0;
      this.timer = null;
      this.timeScale = 1.0;
      this.targetSlowFactor = 0.0; // 0 = normal, 1 = full slowmo
      this.slowFactor = 0.0;
      this.manualSlow = false;
      this.rainMode = 'none';
      this.heartTimer = 0;
      this.voiceLastTime = 0;
    }

    unlock() {
      if (this.ready) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.noiseBuf = makeNoiseBuffer(this.ctx, 2.5);

      // Master chain: compressor -> masterGain -> destination
      this.masterComp = this.ctx.createDynamicsCompressor();
      this.masterComp.threshold.value = -14;
      this.masterComp.knee.value = 18;
      this.masterComp.ratio.value = 6;
      this.masterComp.attack.value = 0.006;
      this.masterComp.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterComp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Music bus with dynamic slow-mo filter + analog tape saturator + sidechain duck
      this.musicDuck = this.ctx.createGain();
      this.musicDuck.gain.value = 1.0;

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 15000;
      this.musicFilter.Q.value = 1.6;

      this.tapeSat = this.ctx.createWaveShaper();
      this.tapeSat.curve = makeDistortionCurve(6);
      this.tapeSat.oversample = '2x';

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.56;

      // Live FFT AnalyserNode for real-time audio-reactive visualizer!
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.spectrumData = new Uint8Array(this.analyser.frequencyBinCount);

      this.musicDuck.connect(this.tapeSat);
      this.tapeSat.connect(this.musicFilter);
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.analyser);
      this.analyser.connect(this.masterComp);

      // Lush stereo reverb send
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = makeImpulse(this.ctx, 2.1, 2.8);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.28;
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(this.musicFilter);

      // Stereo delay send
      this.delayL = this.ctx.createDelay(1.0);
      this.delayR = this.ctx.createDelay(1.0);
      this.delayL.delayTime.value = 0.26;
      this.delayR.delayTime.value = 0.39;
      this.delayFb = this.ctx.createGain();
      this.delayFb.gain.value = 0.34;
      this.delayMix = this.ctx.createGain();
      this.delayMix.gain.value = 0.22;
      this.delayL.connect(this.delayFb);
      this.delayFb.connect(this.delayR);
      this.delayR.connect(this.delayMix);
      this.delayMix.connect(this.musicFilter);

      // SFX bus
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.68;
      this.sfxGain.connect(this.masterComp);

      // Continuous rain bed
      this.rainSrc = this.ctx.createBufferSource();
      this.rainSrc.buffer = this.noiseBuf;
      this.rainSrc.loop = true;
      this.rainFilter = this.ctx.createBiquadFilter();
      this.rainFilter.type = 'bandpass';
      this.rainFilter.frequency.value = 1400;
      this.rainFilter.Q.value = 0.45;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      this.rainSrc.connect(this.rainFilter);
      this.rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterComp);
      this.rainSrc.start();

      this.ready = true;
      this.applyRain();

      if (this.currentTrackId && !this.playing) {
        this.startTrack(this.currentTrackId);
      }
      this.startScheduler();
    }

    setMusicVolume(v) {
      if (this.ready) this.musicGain.gain.setTargetAtTime(RZ.clamp(v, 0, 1) * 0.85, this.ctx.currentTime, 0.04);
    }

    setSfxVolume(v) {
      if (this.ready) this.sfxGain.gain.setTargetAtTime(RZ.clamp(v, 0, 1) * 0.9, this.ctx.currentTime, 0.04);
    }

    getSpectrum() {
      if (!this.ready || !this.analyser || !this.playing || this.muted) return null;
      this.analyser.getByteFrequencyData(this.spectrumData);
      return this.spectrumData;
    }

    setMuted(m) {
      this.muted = m;
      RZ.save.muted = m;
      RZ.persistSave();
      if (this.ready) {
        this.masterGain.gain.setTargetAtTime(m ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    setRain(mode) {
      this.rainMode = mode || 'none';
      this.applyRain();
    }

    applyRain() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      const map = {
        heavy: { gain: 0.13, freq: 1700 },
        light: { gain: 0.06, freq: 1300 },
        indoor: { gain: 0.035, freq: 520 },
        none: { gain: 0.0, freq: 900 }
      };
      const cfg = map[this.rainMode] || map.none;
      this.rainGain.gain.setTargetAtTime(cfg.gain, t, 0.35);
      this.rainFilter.frequency.setTargetAtTime(cfg.freq, t, 0.35);
    }

    setSlowmo(active) {
      this.targetSlowFactor = active || this.manualSlow ? 1.0 : 0.0;
    }

    update(realDt) {
      if (!this.ready) return;
      const target = this.manualSlow ? 1.0 : this.targetSlowFactor;
      this.slowFactor = RZ.lerp(this.slowFactor, target, Math.min(1, realDt * 12));
      const tr = TRACKS[this.currentTrackId];
      const baseCut = tr ? tr.filterBase : 14000;
      const cutoff = RZ.lerp(baseCut, 440, this.slowFactor);
      const q = RZ.lerp(1.3, 4.4, this.slowFactor);
      const t = this.ctx.currentTime;
      this.musicFilter.frequency.setTargetAtTime(cutoff, t, 0.03);
      this.musicFilter.Q.setTargetAtTime(q, t, 0.03);
      this.reverbGain.gain.setTargetAtTime(RZ.lerp(0.26, 0.62, this.slowFactor), t, 0.05);

      // Visceral slow-mo heartbeat pulse
      if (this.slowFactor > 0.35 && !this.muted) {
        this.heartTimer -= realDt;
        if (this.heartTimer <= 0) {
          this.playHeartbeat();
          this.heartTimer = 0.62;
        }
      }
    }

    playHeartbeat() {
      const t = this.ctx.currentTime;
      for (const offset of [0, 0.16]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(offset === 0 ? 78 : 60, t + offset);
        osc.frequency.exponentialRampToValueAtTime(32, t + offset + 0.14);
        g.gain.setValueAtTime(0.001, t + offset);
        g.gain.linearRampToValueAtTime(offset === 0 ? 0.24 : 0.15, t + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.18);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + offset);
        osc.stop(t + offset + 0.2);
      }
    }

    startTrack(id) {
      if (!TRACKS[id]) return;
      if (this.currentTrackId === id && this.playing) return;
      this.currentTrackId = id;
      this.step = 0;
      this.bar = 0;
      this.playing = true;
      if (this.ready) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
        const beat = 60 / TRACKS[id].bpm;
        this.delayL.delayTime.setTargetAtTime(beat * 0.5, this.ctx.currentTime, 0.05);
        this.delayR.delayTime.setTargetAtTime(beat * 0.75, this.ctx.currentTime, 0.05);
      }
    }

    stopMusic() {
      this.playing = false;
    }

    startScheduler() {
      if (this.timer) return;
      this.timer = setInterval(() => this.schedulerTick(), 24);
    }

    schedulerTick() {
      if (!this.ready || !this.playing || !this.currentTrackId) return;
      const tr = TRACKS[this.currentTrackId];
      if (!tr) return;
      const now = this.ctx.currentTime;
      if (this.nextStepTime < now - 0.18) this.nextStepTime = now + 0.04;

      const tempoMult = RZ.lerp(1.0, 0.62, this.slowFactor);
      const stepDur = (60 / tr.bpm / 4) / tempoMult;

      while (this.nextStepTime < now + 0.12) {
        const s = this.step;
        const swingOffset = (s % 2 === 1) ? tr.swing * stepDur : 0;
        this.scheduleStep(tr, s, this.bar, this.nextStepTime + swingOffset, stepDur);
        this.nextStepTime += stepDur;
        this.step = (this.step + 1) % 16;
        if (this.step === 0) this.bar = (this.bar + 1) % 16;
      }
    }

    scheduleStep(tr, s, bar, time, dur) {
      const pitchMult = Math.pow(2, (-5 * this.slowFactor) / 12);
      const chordIdx = bar % 4;
      const isB = (bar % 8) >= 4;
      const isLeadOn = bar >= 2 || tr.style === 'ambient';
      const chord = tr.chords[chordIdx];

      // Sidechain pumping pad on bar start
      if (s === 0 || (tr.style !== 'ambient' && s === 8)) {
        const padLen = tr.style === 'ambient' ? dur * 16 : dur * 8.2;
        this.playPad(chord, time, padLen, pitchMult, tr.style === 'ambient' ? 0.12 : 0.085);
      }

      // Kick + sidechain duck
      if (tr.kick[s]) {
        this.playKick(time, tr.style === 'industrial' || tr.style === 'finale' ? 0.85 : 0.68, pitchMult);
        if (tr.style !== 'ambient') {
          this.musicDuck.gain.setValueAtTime(0.68, time);
          this.musicDuck.gain.linearRampToValueAtTime(1.0, time + dur * 2.2);
        }
      }

      // Gated reverb snare (+ punchy drum fills on bar 4 / 8 / 12!)
      const isFill = tr.style !== 'ambient' && (bar % 4 === 3) && (s === 13 || s === 14 || s === 15);
      if (tr.snare[s] || isFill) {
        this.playSnare(time, tr.style === 'ambient' ? 0.18 : (isFill ? 0.32 : 0.44), isFill ? pitchMult * 1.15 : pitchMult);
      }

      // Crisp hi-hats
      if (tr.hat[s]) {
        const accent = s % 4 === 2 ? 0.14 : (s % 2 === 0 ? 0.085 : 0.055);
        this.playHat(time, tr.style === 'ambient' ? accent * 0.45 : accent, s % 4 === 2 && tr.style === 'arcade');
      }

      // Bassline
      const bassNote = n((isB ? tr.bassB : tr.bassA)[s]);
      if (bassNote !== null) {
        const fat = tr.style === 'industrial' || tr.style === 'finale' || tr.style === 'darksynth';
        this.playBass(midiToFreq(bassNote) * pitchMult, time, dur * (tr.style === 'ambient' ? 3.5 : 0.92), fat);
      }

      // Arpeggio
      const arpNote = n((isB ? tr.arpB : tr.arpA)[s]);
      if (arpNote !== null && (bar >= 1 || tr.style !== 'ambient')) {
        this.playArp(midiToFreq(arpNote) * pitchMult, time, dur * 1.15, tr.style);
      }

      // Lead melody
      if (isLeadOn) {
        const leadNote = n((isB ? tr.leadB : tr.leadA)[s]);
        if (leadNote !== null) {
          this.playLead(midiToFreq(leadNote) * pitchMult, time, dur * (tr.style === 'ambient' ? 3.4 : 2.1), tr.style);
        }
      }
    }

    playPad(chord, t, dur, pitchMult, vol) {
      for (let i = 0; i < chord.length; i++) {
        const m = n(chord[i]);
        if (m === null) continue;
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(midiToFreq(m) * pitchMult, t);
        osc.detune.value = (i % 2 === 0 ? -9 : 9);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(1100, t);
        f.frequency.linearRampToValueAtTime(620, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol / chord.length, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(f);
        f.connect(g);
        g.connect(this.musicDuck);
        g.connect(this.reverb);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      }
    }

    playBass(freq, t, dur, fat) {
      const osc = this.ctx.createOscillator();
      const osc2 = fat ? this.ctx.createOscillator() : null;
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(fat ? 1050 : 620, t);
      f.frequency.exponentialRampToValueAtTime(150, t + dur);
      f.Q.value = fat ? 3.2 : 1.4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(fat ? 0.28 : 0.22, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(f);
      if (osc2) {
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(freq * 0.5, t);
        osc2.detune.value = 5;
        osc2.connect(f);
        osc2.start(t);
        osc2.stop(t + dur + 0.03);
      }
      f.connect(g);
      g.connect(this.musicDuck);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    playArp(freq, t, dur, style) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = style === 'arcade' ? 'square' : style === 'ambient' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      const vol = style === 'ambient' ? 0.065 : style === 'arcade' ? 0.075 : 0.068;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = style === 'arcade' ? 3200 : 2400;
      osc.connect(f);
      f.connect(g);
      g.connect(this.musicDuck);
      g.connect(this.delayL);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    playLead(freq, t, dur, style) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc1.type = style === 'ambient' ? 'sine' : 'sawtooth';
      osc2.type = style === 'ambient' ? 'triangle' : 'sawtooth';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq, t);
      osc2.detune.value = style === 'ambient' ? 4 : 11;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(style === 'industrial' || style === 'finale' ? 4200 : 2900, t);
      f.frequency.exponentialRampToValueAtTime(900, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(style === 'ambient' ? 0.11 : 0.105, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc1.connect(f);
      osc2.connect(f);
      f.connect(g);
      g.connect(this.musicDuck);
      g.connect(this.reverb);
      g.connect(this.delayR);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur + 0.06);
      osc2.stop(t + dur + 0.06);
    }

    playKick(t, vol, pitchMult) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148 * Math.max(0.75, pitchMult), t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.13);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.musicFilter);
      osc.start(t);
      osc.stop(t + 0.24);
    }

    playSnare(t, vol, pitchMult) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1850 * Math.max(0.6, pitchMult);
      f.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      src.connect(f);
      f.connect(g);
      g.connect(this.musicFilter);
      g.connect(this.reverb);
      src.start(t);
      src.stop(t + 0.21);

      const body = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210 * pitchMult, t);
      body.frequency.exponentialRampToValueAtTime(85, t + 0.09);
      bg.gain.setValueAtTime(vol * 0.55, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      body.connect(bg);
      bg.connect(this.musicFilter);
      body.start(t);
      body.stop(t + 0.12);
    }

    playHat(t, vol, open) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = open ? 5800 : 7600;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.14 : 0.042));
      src.connect(f);
      f.connect(g);
      g.connect(this.musicFilter);
      src.start(t);
      src.stop(t + (open ? 0.16 : 0.05));
    }

    // ---------- COMBAT & UI FOLEY SFX ----------
    sfx(name, param) {
      if (!this.ready || this.muted) return;
      const t = this.ctx.currentTime;
      const p = Math.max(0.55, 1 - this.slowFactor * 0.35);

      switch (name) {
        case 'slash': {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'bandpass';
          f.frequency.setValueAtTime(3400 * p, t);
          f.frequency.exponentialRampToValueAtTime(620 * p, t + 0.12);
          f.Q.value = 1.8;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.36, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
          src.connect(f); f.connect(g); g.connect(this.sfxGain);
          src.start(t); src.stop(t + 0.15);
          break;
        }
        case 'kill': {
          // Crisp slice + low impact thump
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'highpass'; f.frequency.value = 1400 * p;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.42, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
          src.connect(f); f.connect(g); g.connect(this.sfxGain);
          src.start(t); src.stop(t + 0.16);

          const th = this.ctx.createOscillator();
          const tg = this.ctx.createGain();
          th.type = 'sine';
          th.frequency.setValueAtTime(160 * p, t);
          th.frequency.exponentialRampToValueAtTime(42, t + 0.14);
          tg.gain.setValueAtTime(0.46, t);
          tg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          th.connect(tg); tg.connect(this.sfxGain);
          th.start(t); th.stop(t + 0.18);
          break;
        }
        case 'deflect': {
          // Iconic metallic katana SHING!
          for (const ratio of [1, 1.49, 2.31]) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = ratio === 1 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(1480 * ratio * p, t);
            osc.frequency.exponentialRampToValueAtTime(1120 * ratio * p, t + 0.28);
            g.gain.setValueAtTime(0.24 / ratio, t);
            g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
            osc.connect(g); g.connect(this.sfxGain);
            osc.start(t); osc.stop(t + 0.36);
          }
          break;
        }
        case 'clash': {
          this.sfx('deflect');
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220 * p, t);
          osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
          g.gain.setValueAtTime(0.26, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.22);
          break;
        }
        case 'gun':
        case 'shotgun':
        case 'sniper': {
          const isShot = name === 'shotgun';
          const isSnip = name === 'sniper';
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.setValueAtTime((isSnip ? 5200 : isShot ? 2400 : 3200) * p, t);
          f.frequency.exponentialRampToValueAtTime(240, t + (isShot ? 0.26 : isSnip ? 0.34 : 0.14));
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(isShot ? 0.44 : isSnip ? 0.5 : 0.28, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + (isShot ? 0.28 : isSnip ? 0.38 : 0.16));
          src.connect(f); f.connect(g); g.connect(this.sfxGain);
          src.start(t); src.stop(t + 0.4);
          const osc = this.ctx.createOscillator();
          const og = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isSnip ? 320 : 180, t);
          osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
          og.gain.setValueAtTime(isShot ? 0.4 : 0.25, t);
          og.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          osc.connect(og); og.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.18);
          break;
        }
        case 'glass': {
          for (let i = 0; i < 6; i++) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            const dt = i * 0.018 + Math.random() * 0.025;
            osc.frequency.setValueAtTime(2400 + Math.random() * 3400, t + dt);
            g.gain.setValueAtTime(0.09, t + dt);
            g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.14);
            osc.connect(g); g.connect(this.sfxGain);
            osc.start(t + dt); osc.stop(t + dt + 0.16);
          }
          break;
        }
        case 'door': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(140 * p, t);
          osc.frequency.exponentialRampToValueAtTime(38, t + 0.16);
          g.gain.setValueAtTime(0.28, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.2);
          break;
        }
        case 'explosion': {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.setValueAtTime(1200, t);
          f.frequency.exponentialRampToValueAtTime(90, t + 0.55);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.6, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
          src.connect(f); f.connect(g); g.connect(this.sfxGain);
          src.start(t); src.stop(t + 0.65);

          const boom = this.ctx.createOscillator();
          const bg = this.ctx.createGain();
          boom.type = 'sine';
          boom.frequency.setValueAtTime(96, t);
          boom.frequency.exponentialRampToValueAtTime(24, t + 0.45);
          bg.gain.setValueAtTime(0.62, t);
          bg.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
          boom.connect(bg); bg.connect(this.sfxGain);
          boom.start(t); boom.stop(t + 0.52);
          break;
        }
        case 'jump':
        case 'walljump': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(name === 'walljump' ? 240 : 170, t);
          osc.frequency.exponentialRampToValueAtTime(name === 'walljump' ? 420 : 300, t + 0.08);
          g.gain.setValueAtTime(0.11, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.1);
          break;
        }
        case 'roll': {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'bandpass'; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(280, t + 0.16);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
          src.connect(f); f.connect(g); g.connect(this.sfxGain);
          src.start(t); src.stop(t + 0.2);
          break;
        }
        case 'pickup': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(520, t);
          osc.frequency.exponentialRampToValueAtTime(840, t + 0.08);
          g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.1);
          break;
        }
        case 'throw': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(420, t);
          osc.frequency.exponentialRampToValueAtTime(140, t + 0.12);
          g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.15);
          break;
        }
        case 'alert': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(660, t);
          osc.frequency.setValueAtTime(980, t + 0.045);
          g.gain.setValueAtTime(0.08, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.13);
          break;
        }
        case 'death': {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.32, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
          src.connect(g); g.connect(this.sfxGain);
          src.start(t); src.stop(t + 0.28);

          const osc = this.ctx.createOscillator();
          const og = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(180, t);
          osc.frequency.exponentialRampToValueAtTime(34, t + 0.34);
          og.gain.setValueAtTime(0.3, t);
          og.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
          osc.connect(og); og.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.38);
          break;
        }
        case 'rewind': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(280, t);
          osc.frequency.exponentialRampToValueAtTime(1240, t + 0.36);
          const f = this.ctx.createBiquadFilter();
          f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 3.0;
          g.gain.setValueAtTime(0.11, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
          osc.connect(f); f.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.44);
          break;
        }
        case 'clear': {
          const notes = [440, 554.37, 659.25, 880];
          notes.forEach((hz, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(hz, t + i * 0.065);
            g.gain.setValueAtTime(0.16, t + i * 0.065);
            g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.065 + 0.42);
            osc.connect(g); g.connect(this.sfxGain);
            osc.start(t + i * 0.065); osc.stop(t + i * 0.065 + 0.45);
          });
          break;
        }
        case 'interrupt': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(320, t);
          osc.frequency.setValueAtTime(150, t + 0.06);
          g.gain.setValueAtTime(0.24, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.24);
          break;
        }
        case 'thunder': {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(85, t + 1.4);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.32, t + 0.06);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
          src.connect(f); f.connect(g); g.connect(this.sfxGain);
          src.start(t); src.stop(t + 1.55);
          break;
        }
        case 'voice': {
          if (t - this.voiceLastTime < 0.048) return;
          this.voiceLastTime = t;
          const profiles = {
            KAI:    { hz: 195, type: 'triangle', vol: 0.055 },
            MERCER: { hz: 165, type: 'sine', vol: 0.06 },
            MINA:   { hz: 495, type: 'sine', vol: 0.048 },
            DIAZ:   { hz: 245, type: 'sawtooth', vol: 0.035 },
            NADIA:  { hz: 345, type: 'triangle', vol: 0.048 },
            ROUX:   { hz: 132, type: 'square', vol: 0.038 },
            ELENA:  { hz: 305, type: 'sine', vol: 0.052 },
            TAPE:   { hz: 760, type: 'square', vol: 0.024 }
          };
          const pr = profiles[param] || profiles.KAI;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = pr.type;
          osc.frequency.setValueAtTime(pr.hz + (Math.random() - 0.5) * pr.hz * 0.14, t);
          g.gain.setValueAtTime(pr.vol, t);
          g.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.05);
          break;
        }
        case 'ui': {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(760, t);
          g.gain.setValueAtTime(0.06, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
          osc.connect(g); g.connect(this.sfxGain);
          osc.start(t); osc.stop(t + 0.06);
          break;
        }
      }
    }
  }

  RZ.audio = new SoundEngine();
})((window.RZ = window.RZ || {}));
