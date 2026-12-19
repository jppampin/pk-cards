import type { ClockPort, IdGeneratorPort, RandomPort } from '@application/ports';
import type { RarityTier } from '@domain/models/card';

export function createWebCryptoRandomAdapter(): RandomPort {
  return {
    next(): number {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const buffer = new Uint32Array(1);
        crypto.getRandomValues(buffer);
        return buffer[0] / 0x100000000;
      }
      return Math.random();
    },
  };
}

export function createSystemClockAdapter(): ClockPort {
  return {
    nowIso: () => new Date().toISOString(),
    nowMs: () => Date.now(),
  };
}

export function createUuidGeneratorAdapter(): IdGeneratorPort {
  return {
    nextId(): string {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
      return `pk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    },
  };
}

export class SoundEffectsEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  warmUp(enabled = true): void {
    if (!enabled) return;
    this.getContext();
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(start);
    osc.stop(start + durationSec);
  }

  playTearTick(enabled: boolean, progressPct: number): void {
    if (!enabled) return;
    // Crisp metallic foil crinkle click rising in pitch as you tear across the top
    const freq = 340 + Math.min(100, Math.max(0, progressPct)) * 5.2;
    this.playTone(freq, 0.055, 'sawtooth', 0.055, 0);
    this.playTone(freq * 1.45, 0.04, 'triangle', 0.045, 0.015);
  }

  playRip(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(220, 0.14, 'sawtooth', 0.09, 0);
    this.playTone(440, 0.18, 'triangle', 0.11, 0.07);
    this.playTone(720, 0.24, 'sine', 0.12, 0.15);
    this.playTone(1046.5, 0.28, 'sine', 0.11, 0.22);
  }

  playMysteryBoxUnlock(enabled: boolean): void {
    if (!enabled) return;
    // Heavy metallic latch clunk + rising magical chest opening fanfare
    this.playTone(110, 0.18, 'square', 0.09, 0);
    this.playTone(220, 0.15, 'triangle', 0.1, 0.1);
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, i) => {
      this.playTone(f, 0.45, 'triangle', 0.125, 0.22 + i * 0.075);
    });
  }

  playCardFlip(enabled: boolean, rarity: RarityTier): void {
    this.playCardRevealBurst(enabled, rarity);
  }

  playAbsolEclipseCharge(enabled: boolean): void {
    if (!enabled) return;
    // Extended ~4.1s anime Eclipse cutscene orchestral-synth buildup accelerating into climax
    const harp = [
      { t: 0.1, f: 293.66, g: 0.075 }, // D4
      { t: 0.56, f: 311.13, g: 0.08 }, // Eb4
      { t: 1.04, f: 440.0, g: 0.09 }, // A4
      { t: 1.5, f: 587.33, g: 0.095 }, // D5
      { t: 1.94, f: 622.25, g: 0.105 }, // Eb5
      { t: 2.34, f: 880.0, g: 0.115 }, // A5
      { t: 2.7, f: 587.33, g: 0.11 }, // D5
      { t: 3.02, f: 880.0, g: 0.125 }, // A5
      { t: 3.3, f: 1174.66, g: 0.135 }, // D6
      { t: 3.56, f: 1244.51, g: 0.14 }, // Eb6
      { t: 3.82, f: 1760.0, g: 0.15 }, // A6
    ];
    harp.forEach(({ t, f, g }) => this.playTone(f, 0.36, 'sine', g, t));
    // Deep accelerating eclipse heartbeat pulses
    [0.2, 1.05, 1.85, 2.52, 3.05, 3.48, 3.84].forEach((t, i) => {
      this.playTone(68 + i * 7, 0.26, 'triangle', 0.105 + i * 0.01, t);
    });
  }

  playAbsolEclipseBurst(enabled: boolean): void {
    if (!enabled) return;
    // Sequential TRIPLE Night Slash blade sweeps (0ms, 180ms, 340ms)
    this.playTone(1420, 0.14, 'sawtooth', 0.1, 0);
    this.playTone(620, 0.16, 'sawtooth', 0.08, 0.04);
    this.playTone(1680, 0.14, 'sawtooth', 0.11, 0.18);
    this.playTone(760, 0.18, 'sawtooth', 0.09, 0.22);
    this.playTone(1960, 0.18, 'sawtooth', 0.12, 0.34);
    // Supernova sub-bass boom
    this.playTone(62, 0.55, 'sine', 0.18, 0.34);
    // Grand heroic silver-crimson crystalline fanfare
    const fanfare = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0, 2349.32];
    fanfare.forEach((f, i) => {
      this.playTone(f, 0.72, 'triangle', 0.135, 0.42 + i * 0.08);
    });
  }

  playElementalCue(enabled: boolean, element: string): void {
    if (!enabled) return;
    if (element === 'lightning') {
      [980, 1420, 740, 1680, 1120].forEach((f, i) =>
        this.playTone(f, 0.06, 'sawtooth', 0.06, i * 0.09),
      );
      return;
    }
    if (element === 'water') {
      [340, 480, 620, 820].forEach((f, i) =>
        this.playTone(f, 0.16, 'sine', 0.075, i * 0.12),
      );
      return;
    }
    if (element === 'fire') {
      [140, 190, 260, 340].forEach((f, i) =>
        this.playTone(f, 0.2, 'sawtooth', 0.065, i * 0.11),
      );
      return;
    }
    if (element === 'psychic') {
      [520, 660, 790, 1040].forEach((f, i) =>
        this.playTone(f, 0.24, 'sine', 0.07, i * 0.12),
      );
      return;
    }
    this.playTone(392, 0.16, 'triangle', 0.06, 0.05);
    this.playTone(523.25, 0.18, 'triangle', 0.065, 0.18);
  }

  playChargeShake(enabled: boolean, rarity: RarityTier): void {
    if (!enabled) return;
    const isEpic =
      rarity === 'secret_rare' ||
      rarity === 'ultra_rare' ||
      rarity === 'holo_rare' ||
      rarity === 'rare';
    if (isEpic) {
      // Pokémon evolution-style accelerating heartbeat + chromatic glimpse pings (~2.1s)
      const beats = [
        { t: 0.12, f: 165, g: 0.07 },
        { t: 0.42, f: 330, g: 0.085 },
        { t: 0.72, f: 196, g: 0.08 },
        { t: 0.96, f: 415, g: 0.095 },
        { t: 1.24, f: 247, g: 0.09 },
        { t: 1.44, f: 523, g: 0.11 },
        { t: 1.66, f: 311, g: 0.1 },
        { t: 1.82, f: 659, g: 0.12 },
        { t: 1.98, f: 784, g: 0.13 },
      ];
      beats.forEach(({ t, f, g }) => {
        this.playTone(f, 0.16, 'triangle', g, t);
      });
      return;
    }

    // Regular card suspense charge (~1.3s) with 2 glimpse pings
    const normalBeats = [
      { t: 0.1, f: 185, g: 0.065 },
      { t: 0.38, f: 330, g: 0.08 },
      { t: 0.72, f: 233, g: 0.075 },
      { t: 0.92, f: 440, g: 0.095 },
      { t: 1.15, f: 554, g: 0.1 },
    ];
    normalBeats.forEach(({ t, f, g }) => {
      this.playTone(f, 0.14, 'triangle', g, t);
    });
  }

  playCardRevealBurst(enabled: boolean, rarity: RarityTier): void {
    if (!enabled) return;
    // Deep impact sub-boom + dazzling crystal burst
    this.playTone(92, 0.28, 'sine', 0.16, 0);
    this.playTone(180, 0.18, 'sawtooth', 0.09, 0);
    this.playTone(1046.5, 0.26, 'sine', 0.13, 0.03);
    if (rarity === 'secret_rare') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
      notes.forEach((n, i) => this.playTone(n, 0.52, 'triangle', 0.14, 0.08 + i * 0.07));
      return;
    }
    if (rarity === 'ultra_rare') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((n, i) => this.playTone(n, 0.45, 'triangle', 0.13, 0.08 + i * 0.07));
      return;
    }
    if (rarity === 'holo_rare') {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, i) => this.playTone(n, 0.36, 'sine', 0.12, 0.08 + i * 0.065));
      return;
    }
    if (rarity === 'rare') {
      this.playTone(440, 0.22, 'sine', 0.11, 0.07);
      this.playTone(659.25, 0.28, 'sine', 0.11, 0.15);
      this.playTone(880, 0.32, 'sine', 0.1, 0.23);
      return;
    }
    this.playTone(523.25, 0.2, 'sine', 0.09, 0.06);
    this.playTone(659.25, 0.22, 'sine', 0.08, 0.13);
  }

  playPageTurn(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(190, 0.07, 'sine', 0.05, 0);
    this.playTone(310, 0.09, 'triangle', 0.045, 0.045);
  }

  playSlabStamp(enabled: boolean, grade: number): void {
    if (!enabled) return;
    this.playTone(150, 0.12, 'square', 0.07, 0);
    this.playGradeComplete(enabled, grade);
  }

  playGradeComplete(enabled: boolean, grade: number): void {
    if (!enabled) return;
    const baseNotes = grade >= 10 ? [587.33, 739.99, 880, 1174.66] : [440, 554.37, 659.25];
    baseNotes.forEach((n, i) => this.playTone(n, 0.3, 'triangle', 0.13, i * 0.09));
  }

  playCoin(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(987.77, 0.1, 'sine', 0.1, 0);
    this.playTone(1318.51, 0.22, 'sine', 0.11, 0.08);
  }
}
