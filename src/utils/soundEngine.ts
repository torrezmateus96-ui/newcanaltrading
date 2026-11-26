import type { SfxType } from '../types/production.ts';

class LabSoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public triggerSfx(type: SfxType, levelDb = -15): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gainScalar = Math.min(0.38, Math.max(0.04, Math.pow(10, levelDb / 20)));

    switch (type) {
      case 'ui_box_snap': {
        // Dry double mechanical click when copper bounding box locks onto keyword
        [0, 0.075].forEach((offset, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(idx === 0 ? 2750 : 3400, now + offset);
          osc.frequency.exponentialRampToValueAtTime(980, now + offset + 0.04);
          gain.gain.setValueAtTime(gainScalar * (idx === 0 ? 1 : 0.72), now + offset);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.045);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.05);
        });
        break;
      }

      case 'whip_whoosh_dof': {
        // Short filtered low-mid air transition for Camera Lens Blur Whip Pan (no cheesy long swoosh)
        const noise = ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer(ctx, 0.2);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(2.2, now);
        filter.frequency.setValueAtTime(170, now);
        filter.frequency.exponentialRampToValueAtTime(680, now + 0.09);
        filter.frequency.exponentialRampToValueAtTime(210, now + 0.19);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(gainScalar * 1.15, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.195);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.2);
        break;
      }

      case 'trim_scratch': {
        // Crisp ruler/pen strike-through foley for Trim Paths
        const noise = ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer(ctx, 0.14);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(4.5, now);
        filter.frequency.setValueAtTime(2400, now);
        filter.frequency.linearRampToValueAtTime(4100, now + 0.13);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(gainScalar * 0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.135);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.14);
        break;
      }

      case 'odometer_roll': {
        // Rapid 6-tick digital/mechanical slot-machine counter roll
        for (let i = 0; i < 6; i++) {
          const t = now + i * 0.048;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1650 + i * 110, t);
          osc.frequency.exponentialRampToValueAtTime(720, t + 0.025);
          gain.gain.setValueAtTime(gainScalar * 0.68, t);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.03);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.032);
        }
        break;
      }

      case 'stamp_thud':
      case 'pop_dual_latch': {
        // Tight damped low thud + crisp transient latch when validation sticker hits Z3 Anchor
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(118, now);
        sub.frequency.exponentialRampToValueAtTime(46, now + 0.16);
        subGain.gain.setValueAtTime(gainScalar * 1.35, now);
        subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
        sub.connect(subGain);
        subGain.connect(ctx.destination);
        sub.start(now);
        sub.stop(now + 0.18);

        const click = ctx.createOscillator();
        const clickGain = ctx.createGain();
        click.type = 'triangle';
        click.frequency.setValueAtTime(1950, now);
        click.frequency.exponentialRampToValueAtTime(800, now + 0.03);
        clickGain.gain.setValueAtTime(gainScalar * 0.65, now);
        clickGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
        click.connect(clickGain);
        clickGain.connect(ctx.destination);
        click.start(now);
        click.stop(now + 0.04);
        break;
      }

      case 'key_typewriter': {
        // 4 crisp tactile mechanical keyboard switch clacks for comment typing
        [0, 0.09, 0.17, 0.26].forEach((offset, idx) => {
          const t = now + offset;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(2100 + (idx % 2) * 260, t);
          osc.frequency.exponentialRampToValueAtTime(640, t + 0.022);
          gain.gain.setValueAtTime(gainScalar * 0.45, t);
          gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.026);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.03);
        });
        break;
      }

      case 'cursor_click_dm':
      default: {
        // Mouse click down/up + soft low card expansion pop
        const click = ctx.createOscillator();
        const clickGain = ctx.createGain();
        click.type = 'triangle';
        click.frequency.setValueAtTime(3100, now);
        click.frequency.exponentialRampToValueAtTime(1200, now + 0.028);
        clickGain.gain.setValueAtTime(gainScalar * 0.85, now);
        clickGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
        click.connect(clickGain);
        clickGain.connect(ctx.destination);
        click.start(now);
        click.stop(now + 0.035);

        const pop = ctx.createOscillator();
        const popGain = ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(145, now + 0.08);
        pop.frequency.exponentialRampToValueAtTime(290, now + 0.19);
        popGain.gain.setValueAtTime(gainScalar * 0.95, now + 0.08);
        popGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.21);
        pop.connect(popGain);
        popGain.connect(ctx.destination);
        pop.start(now + 0.08);
        pop.stop(now + 0.22);
        break;
      }
    }
  }
}

export const labSoundEngine = new LabSoundEngine();
