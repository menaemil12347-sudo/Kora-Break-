import { useEffect, useState } from 'react';

const MUTE_STORAGE_KEY = 'korabreak_sound_muted';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let mutedState = readInitialMuted();
const listeners = new Set<(muted: boolean) => void>();

function readInitialMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isSoundMuted(): boolean {
  return mutedState;
}

export function setSoundMuted(next: boolean): void {
  mutedState = next;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((cb) => cb(mutedState));
}

export function toggleSoundMuted(): boolean {
  const next = !mutedState;
  setSoundMuted(next);
  return next;
}

export function useSoundMute(): [boolean, () => void] {
  const [muted, setMuted] = useState<boolean>(mutedState);
  useEffect(() => {
    const listener = (val: boolean) => setMuted(val);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return [muted, () => toggleSoundMuted()];
}

function getContext(): AudioContext | null {
  if (mutedState || typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playClapBurst(ctx: AudioContext, startTime: number, count: number, volume: number): void {
  const buffer = getNoiseBuffer(ctx);
  for (let i = 0; i < count; i += 1) {
    const offset = startTime + i * 0.055 + Math.random() * 0.025;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100 + Math.random() * 1400;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    const peak = volume * (0.65 + Math.random() * 0.45);
    gain.gain.setValueAtTime(0.0001, offset);
    gain.gain.exponentialRampToValueAtTime(peak, offset + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, offset + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(offset, Math.random() * 0.3, 0.11);
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  endFreq?: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Cheerful chime + light synthesized stadium applause for a correct answer.
 */
export function playCorrectSound(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Uplifting major chime
  playTone(ctx, 523.25, now, 0.18, 'triangle', 0.14); // C5
  playTone(ctx, 659.25, now + 0.08, 0.2, 'triangle', 0.14); // E5
  playTone(ctx, 783.99, now + 0.16, 0.32, 'sine', 0.16); // G5

  // Light synthesized applause
  playClapBurst(ctx, now + 0.08, 8, 0.065);
}

/**
 * Light referee-style error whistle + gentle low tone for wrong/timeout.
 */
export function playWrongSound(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Short downward referee whistle
  playTone(ctx, 980, now, 0.14, 'sine', 0.09, 640);
  playTone(ctx, 720, now + 0.15, 0.22, 'triangle', 0.09, 340);

  // Subtle low buzzer undertone
  playTone(ctx, 185, now + 0.02, 0.34, 'sawtooth', 0.035, 130);
}

/**
 * Energetic celebration fanfare + crowd applause for streak bonus (2+ in a row).
 */
export function playStreakSound(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((n, idx) => {
    playTone(ctx, n, now + idx * 0.075, idx === notes.length - 1 ? 0.42 : 0.2, 'triangle', 0.16);
  });
  // High sparkle shimmer
  playTone(ctx, 1318.5, now + 0.28, 0.35, 'sine', 0.09);

  // Fuller celebration applause
  playClapBurst(ctx, now + 0.1, 14, 0.085);
}

/**
 * Big stadium victory fanfare for winning Guess the Opponent or an Online 1v1 room.
 */
export function playWinSound(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  playTone(ctx, 523.25, now, 0.16, 'triangle', 0.16); // C5
  playTone(ctx, 659.25, now + 0.12, 0.16, 'triangle', 0.16); // E5
  playTone(ctx, 783.99, now + 0.24, 0.18, 'triangle', 0.16); // G5
  // Triumph chord
  playTone(ctx, 523.25, now + 0.38, 0.55, 'sine', 0.11);
  playTone(ctx, 659.25, now + 0.38, 0.55, 'sine', 0.11);
  playTone(ctx, 783.99, now + 0.38, 0.55, 'sine', 0.11);
  playTone(ctx, 1046.5, now + 0.38, 0.65, 'triangle', 0.14);

  playClapBurst(ctx, now + 0.22, 18, 0.09);
}
