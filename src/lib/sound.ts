"use client";

/**
 * Efek suara lembut disintesis dengan Web Audio — tanpa file audio,
 * jadi ringan dan tetap jalan offline.
 */

let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(value: boolean) {
  muted = value;
  if (value && typeof window !== "undefined") window.speechSynthesis?.cancel();
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.18) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export type Sfx = "pop" | "sparkle" | "clap" | "flip" | "oops" | "stamp";

export function play(sfx: Sfx) {
  if (muted) return;
  switch (sfx) {
    case "pop":
      tone(520, 0, 0.09, "sine", 0.2);
      tone(780, 0.03, 0.08, "sine", 0.12);
      break;
    case "flip":
      tone(380, 0, 0.07, "triangle", 0.14);
      break;
    case "stamp":
      tone(220, 0, 0.12, "square", 0.08);
      tone(660, 0.05, 0.1, "sine", 0.14);
      break;
    case "oops":
      tone(330, 0, 0.12, "triangle", 0.12);
      tone(262, 0.1, 0.16, "triangle", 0.12);
      break;
    case "sparkle":
      [880, 1175, 1568, 2093].forEach((f, i) => tone(f, i * 0.06, 0.18, "sine", 0.1));
      break;
    case "clap":
      // arpeggio perayaan
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.22, "triangle", 0.16));
      break;
  }
}

/** Lafalkan nama benda dengan suara bahasa Indonesia bila tersedia */
export function speak(text: string) {
  if (muted || typeof window === "undefined" || !window.speechSynthesis) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "id-ID";
  u.rate = 0.9;
  u.pitch = 1.2;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("id"));
  if (voice) u.voice = voice;
  synth.speak(u);
}

export function playUrl(url: string | undefined) {
  if (muted || !url || typeof window === "undefined") return;
  void new Audio(url).play().catch(() => {});
}
