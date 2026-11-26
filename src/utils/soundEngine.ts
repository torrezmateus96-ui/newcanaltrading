import type { SfxType } from '../types/production.ts';

class LabSoundEngine {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private timeData: Uint8Array<ArrayBuffer> | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  private ensureContext(): { ctx: AudioContext; bus: AudioNode } | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Broadcast Master Processing Chain:
      // Highpass 32Hz -> Warm Harmonic Soft-Clipper -> Punchy Broadcast Compressor -> Analyser -> Destination
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 32;

      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = (i * 2) / 1024 - 1;
        curve[i] = Math.tanh(x * 1.65);
      }
      shaper.curve = curve;
      shaper.oversample = '2x';

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 10;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.002;
      comp.release.value = 0.085;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.92;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;

      hp.connect(shaper);
      shaper.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      this.masterBus = hp as unknown as GainNode;
      this.analyser = analyser;
      this.timeData = new Uint8Array(new ArrayBuffer(analyser.fftSize));
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return {
      ctx: this.ctx,
      bus: (this.masterBus as unknown as AudioNode) ?? this.ctx.destination,
    };
  }

  /**
   * Returns 0..1 instantaneous RMS level for the 9:16 HUD transient meter.
   */
  public getLiveMeterLevel(): number {
    if (!this.analyser || !this.timeData || !this.ctx || this.ctx.state !== 'running') {
      return 0;
    }
    this.analyser.getByteTimeDomainData(this.timeData);
    let sumSq = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const v = (this.timeData[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / this.timeData.length);
    return Math.min(1, rms * 3.8);
  }

  /**
   * Generates warm pink-noise buffer (1/f spectrum) so air whooshes and foley
   * sound like studio cinema recordings instead of harsh digital white static.
   */
  private getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.pinkNoiseBuffer && this.pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseBuffer;
    }
    const durationSec = 0.85;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    this.pinkNoiseBuffer = buffer;
    return buffer;
  }

  private playSubMembrane(
    ctx: AudioContext,
    bus: AudioNode,
    startTime: number,
    startHz: number,
    endHz: number,
    duration: number,
    gainPeak: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, endHz), startTime + duration);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playFoleyTransient(
    ctx: AudioContext,
    bus: AudioNode,
    startTime: number,
    centerHz: number,
    q: number,
    duration: number,
    gainPeak: number
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getPinkNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centerHz, startTime);
    bp.Q.setValueAtTime(q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(bus);
    src.start(startTime, Math.random() * 0.25, duration + 0.015);
  }

  public triggerSfx(type: SfxType, levelDb = -14): void {
    const ready = this.ensureContext();
    if (!ready) return;
    const { ctx, bus } = ready;

    const now = ctx.currentTime;
    const g = Math.min(0.55, Math.max(0.03, Math.pow(10, levelDb / 20)));

    switch (type) {
      case 'impact_cold_open': {
        // 00:00 Hook Impact: Sub chest hit + optical shutter lock + crisp air snap
        this.playSubMembrane(ctx, bus, now, 112, 36, 0.24, g * 1.45);
        this.playFoleyTransient(ctx, bus, now, 2850, 3.2, 0.042, g * 1.1);
        this.playFoleyTransient(ctx, bus, now + 0.032, 4200, 4.5, 0.028, g * 0.75);

        const air = ctx.createBufferSource();
        air.buffer = this.getPinkNoiseBuffer(ctx);
        const lp = ctx.createBiquadFilter();
        lp.type = 'bandpass';
        lp.Q.value = 1.6;
        lp.frequency.setValueAtTime(920, now);
        lp.frequency.exponentialRampToValueAtTime(190, now + 0.18);
        const airGain = ctx.createGain();
        airGain.gain.setValueAtTime(g * 0.9, now);
        airGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
        air.connect(lp);
        lp.connect(airGain);
        airGain.connect(bus);
        air.start(now, 0.02, 0.2);
        break;
      }

      case 'whip_whoosh_dof': {
        // Studio Whip-Pan + Camera Lens Blur: Low-end air displacement + contoured bandpass sweep + focus lock click
        this.playSubMembrane(ctx, bus, now + 0.035, 92, 38, 0.19, g * 1.25);

        const whip = ctx.createBufferSource();
        whip.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(1.85, now);
        bp.frequency.setValueAtTime(140, now);
        bp.frequency.exponentialRampToValueAtTime(1480, now + 0.085);
        bp.frequency.exponentialRampToValueAtTime(175, now + 0.22);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(g * 1.55, now + 0.075);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.23);

        whip.connect(bp);
        bp.connect(gain);
        gain.connect(bus);
        whip.start(now, 0.05, 0.25);

        // Subtle lens aperture focus-lock tick at end of whip
        this.playFoleyTransient(ctx, bus, now + 0.16, 3100, 5.0, 0.024, g * 0.55);
        break;
      }

      case 'zoom_zspace_punch': {
        // Z-Space Hyper-Zoom through chart into Odometer: Doppler air rush + deep sub punch + metallic lock
        const rush = ctx.createBufferSource();
        rush.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(2.4, now);
        bp.frequency.setValueAtTime(220, now);
        bp.frequency.exponentialRampToValueAtTime(2350, now + 0.11);
        bp.frequency.exponentialRampToValueAtTime(280, now + 0.24);

        const rg = ctx.createGain();
        rg.gain.setValueAtTime(0.001, now);
        rg.gain.linearRampToValueAtTime(g * 1.4, now + 0.09);
        rg.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);

        rush.connect(bp);
        bp.connect(rg);
        rg.connect(bus);
        rush.start(now, 0.1, 0.26);

        this.playSubMembrane(ctx, bus, now + 0.07, 128, 40, 0.22, g * 1.5);
        this.playFoleyTransient(ctx, bus, now + 0.11, 2600, 4.2, 0.035, g * 0.9);
        break;
      }

      case 'shutter_flash_cut': {
        // Leica Mechanical Double-Curtain Camera Shutter + Optical Sub-Thump
        this.playFoleyTransient(ctx, bus, now, 3400, 3.8, 0.028, g * 1.15);
        this.playFoleyTransient(ctx, bus, now + 0.048, 2650, 4.2, 0.034, g * 1.05);
        this.playSubMembrane(ctx, bus, now + 0.015, 105, 44, 0.16, g * 1.15);
        break;
      }

      case 'ui_dock_transition': {
        // Smooth magnetic slide + pneumatic Z3 dock latch into Diegetic Rig
        const slide = ctx.createBufferSource();
        slide.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 2.6;
        bp.frequency.setValueAtTime(320, now);
        bp.frequency.exponentialRampToValueAtTime(1150, now + 0.12);

        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.001, now);
        sg.gain.linearRampToValueAtTime(g * 0.95, now + 0.06);
        sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);

        slide.connect(bp);
        bp.connect(sg);
        sg.connect(bus);
        slide.start(now, 0.15, 0.16);

        this.playSubMembrane(ctx, bus, now + 0.1, 96, 48, 0.14, g * 1.1);
        this.playFoleyTransient(ctx, bus, now + 0.105, 2950, 4.8, 0.03, g * 0.95);
        break;
      }

      case 'ui_box_snap': {
        // Precision Caliper Clamp when Copper Bounding Box locks onto keyword
        this.playSubMembrane(ctx, bus, now, 95, 52, 0.09, g * 0.85);
        this.playFoleyTransient(ctx, bus, now, 2900, 4.6, 0.026, g * 1.1);
        this.playFoleyTransient(ctx, bus, now + 0.055, 3850, 5.2, 0.022, g * 0.88);

        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'sine';
        body.frequency.setValueAtTime(1480, now);
        body.frequency.exponentialRampToValueAtTime(620, now + 0.035);
        bg.gain.setValueAtTime(g * 0.42, now);
        bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.038);
        body.connect(bg);
        bg.connect(bus);
        body.start(now);
        body.stop(now + 0.042);
        break;
      }

      case 'trim_scratch': {
        // Textured architectural carbon-pen strike-through across retail myth
        const pen = ctx.createBufferSource();
        pen.buffer = this.getPinkNoiseBuffer(ctx);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(3.6, now);
        bp.frequency.setValueAtTime(1850, now);
        bp.frequency.exponentialRampToValueAtTime(4300, now + 0.155);

        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(g * 1.25, now + 0.025);
        pg.gain.setValueAtTime(g * 1.1, now + 0.11);
        pg.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);

        pen.connect(bp);
        bp.connect(pg);
        pg.connect(bus);
        pen.start(now, 0.08, 0.18);

        this.playFoleyTransient(ctx, bus, now + 0.15, 3400, 5.0, 0.022, g * 0.7);
        break;
      }

      case 'odometer_roll': {
        // 10-step decelerating Swiss mechanical split-flap / optical encoder cascade + final lock thud
        const offsets = [0, 0.032, 0.066, 0.104, 0.146, 0.194, 0.248, 0.31, 0.382, 0.465];
        offsets.forEach((offset, idx) => {
          const t = now + offset;
          const isFinal = idx === offsets.length - 1;
          this.playFoleyTransient(
            ctx,
            bus,
            t,
            2200 + idx * 130,
            5.5,
            isFinal ? 0.038 : 0.02,
            g * (isFinal ? 1.15 : 0.72)
          );

          const body = ctx.createOscillator();
          const bg = ctx.createGain();
          body.type = 'sine';
          body.frequency.setValueAtTime(980 + idx * 45, t);
          body.frequency.exponentialRampToValueAtTime(420, t + 0.022);
          bg.gain.setValueAtTime(g * 0.34, t);
          bg.gain.exponentialRampToValueAtTime(0.0008, t + 0.024);
          body.connect(bg);
          bg.connect(bus);
          body.start(t);
          body.stop(t + 0.026);

          if (isFinal) {
            this.playSubMembrane(ctx, bus, t, 98, 46, 0.14, g * 1.1);
          }
        });
        break;
      }

      case 'stamp_thud':
      case 'pop_dual_latch': {
        // Heavy damped rubber-metal validation seal hitting Z3 Anchor
        this.playSubMembrane(ctx, bus, now, 122, 42, 0.19, g * 1.45);
        this.playFoleyTransient(ctx, bus, now, 1950, 3.4, 0.038, g * 1.05);
        this.playFoleyTransient(ctx, bus, now + 0.028, 3200, 4.8, 0.024, g * 0.68);
        break;
      }

      case 'key_typewriter': {
        // Custom Lubed Mechanical Keycap Thock (4 realistic staggered keystrokes, zero 8-bit square wave)
        [0, 0.085, 0.165, 0.255].forEach((offset, idx) => {
          const t = now + offset;
          // Housing low-mid thock
          this.playSubMembrane(ctx, bus, t, 240 + (idx % 2) * 28, 88, 0.045, g * 0.75);
          // PBT keycap tactile stem click
          this.playFoleyTransient(ctx, bus, t, 2750 + (idx % 3) * 240, 4.4, 0.024, g * 0.92);
        });
        break;
      }

      case 'word_tick': {
        // Ultra-subtle felt micro-tick for progressive Karaoke word pop
        this.playFoleyTransient(ctx, bus, now, 2100, 5.5, 0.012, g * 0.35);
        break;
      }

      case 'cursor_click_dm':
      default: {
        // Two-stage microswitch mouse click (down + release) + warm card unfurl air-pop
        this.playFoleyTransient(ctx, bus, now, 3450, 5.2, 0.018, g * 1.05);
        this.playFoleyTransient(ctx, bus, now + 0.036, 2550, 5.0, 0.016, g * 0.72);

        // Card unfurl pop 75ms later
        const pop = ctx.createOscillator();
        const pg = ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(125, now + 0.075);
        pop.frequency.exponentialRampToValueAtTime(265, now + 0.175);
        pg.gain.setValueAtTime(0.001, now + 0.075);
        pg.gain.linearRampToValueAtTime(g * 0.95, now + 0.095);
        pg.gain.exponentialRampToValueAtTime(0.0008, now + 0.21);
        pop.connect(pg);
        pg.connect(bus);
        pop.start(now + 0.075);
        pop.stop(now + 0.22);

        this.playFoleyTransient(ctx, bus, now + 0.08, 1650, 2.8, 0.06, g * 0.65);
        break;
      }
    }
  }
}

export const labSoundEngine = new LabSoundEngine();
