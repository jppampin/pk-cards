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
    osc.start(start);
    osc.stop(start + durationSec);
  }

  playRip(enabled: boolean): void {
    if (!enabled) return;
    this.playTone(220, 0.14, 'sawtooth', 0.08, 0);
    this.playTone(440, 0.16, 'triangle', 0.1, 0.08);
    this.playTone(660, 0.2, 'sine', 0.12, 0.16);
  }

  playCardFlip(enabled: boolean, rarity: RarityTier): void {
    if (!enabled) return;
    if (rarity === 'secret_rare' || rarity === 'ultra_rare') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => this.playTone(n, 0.35, 'triangle', 0.14, i * 0.07));
      return;
    }
    if (rarity === 'holo_rare') {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, i) => this.playTone(n, 0.25, 'sine', 0.12, i * 0.06));
      return;
    }
    this.playTone(360, 0.09, 'sine', 0.06, 0);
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
