"use client";

let context: AudioContext | null = null;

/** Tiny synthesised sound effects, so the game ships no audio files. */
export function playBlip(kind: "step" | "interact" | "unlock") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    context ??= new AudioCtx();
    if (context.state === "suspended") void context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    const frequency = kind === "step" ? 180 : kind === "interact" ? 520 : 780;
    const duration = kind === "step" ? 0.05 : kind === "interact" ? 0.09 : 0.35;
    oscillator.type = kind === "step" ? "triangle" : "square";
    oscillator.frequency.setValueAtTime(frequency, now);
    if (kind === "unlock") oscillator.frequency.exponentialRampToValueAtTime(1320, now + duration);
    gain.gain.setValueAtTime(kind === "step" ? 0.02 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch {
    /* audio is optional */
  }
}
