"use client";
import { isMuted } from "./storage";

// Tiny synth: no audio files to download. Browsers only allow it after a first tap.
let ctx: AudioContext | null = null;
let out: AudioNode | null = null;
let tappedAt = -Infinity;

/** Loud enough for a table: everything goes through one volume, and a limiter avoids clipping. */
function mixer(c: AudioContext) {
  const volume = c.createGain();
  volume.gain.value = 3;
  const limiter = c.createDynamicsCompressor();
  volume.connect(limiter).connect(c.destination);
  return volume;
}

export function unlockSound() {
  tappedAt = performance.now();
  if (isMuted()) return; // leaves the music of the phone alone
  try {
    // Without this an iPhone in silent mode plays nothing. The game has its own mute button.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session && session.type !== "playback") session.type = "playback";
    if (!ctx) {
      ctx = new AudioContext();
      out = mixer(ctx);
    }
    // iPhones also use "interrupted", after a call or a change of app
    if (ctx.state !== "running") void ctx.resume();
  } catch {
    // no Web Audio: play silently
  }
}

/** Any tap wakes the sound up, so it is ready before the first effect. */
export function listenForTaps() {
  const events = ["pointerup", "touchend", "click", "keydown"] as const;
  const options = { capture: true, passive: true };
  events.forEach((e) => window.addEventListener(e, unlockSound, options));
  return () => events.forEach((e) => window.removeEventListener(e, unlockSound, options));
}

export function muteSound() {
  void ctx?.suspend();
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "auto";
}

function tone(
  freq: number,
  at: number,
  length: number,
  type: OscillatorType,
  gain = 0.12,
  to = freq,
) {
  if (!ctx || !out || ctx.state === "closed" || isMuted()) return;
  // while a tap is waking it up the clock is stopped: what is asked now plays right after
  if (ctx.state !== "running" && performance.now() - tappedAt > 400) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + length);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(out);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

const chord = (notes: number[], step: number, length: number, type: OscillatorType, gain = 0.1) =>
  notes.forEach((n, i) => tone(n, i * step, length, type, gain));

export const sound = {
  deal: () => tone(260, 0, 0.13, "triangle", 0.12, 560),
  yes: () => chord([392, 587], 0.07, 0.16, "triangle", 0.15),
  no: () => chord([294, 208], 0.08, 0.18, "triangle", 0.15),
  someone: () => tone(720, 0, 0.06, "sine", 0.05),
  tick: (left: number) => tone(left === 1 ? 990 : 740, 0, 0.12, "square", 0.05),
  slam: () => {
    tone(150, 0, 0.32, "sine", 0.3, 42);
    tone(340, 0, 0.16, "triangle", 0.2, 90); // phone speakers have no bass: this is what they play
  },
  drum: () => {
    for (let i = 0; i < 14; i++) tone(260, i * 0.065, 0.055, "triangle", 0.05 + i * 0.009, 170);
  },
  win: () => chord([523, 659, 784, 1047], 0.085, 0.3, "triangle", 0.13),
  lose: () => chord([392, 349, 311, 233], 0.13, 0.26, "sawtooth", 0.045),
  tie: () => chord([440, 440, 440], 0.12, 0.1, "triangle", 0.1),
  finale: () => chord([392, 523, 659, 784, 1047, 1319], 0.1, 0.42, "triangle", 0.13),
};

export const buzz = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // iPhones do not vibrate from the web
  }
};
