"use client";

/**
 * Efek suara lembut disintesis dengan Web Audio — tanpa file audio,
 * jadi ringan dan tetap jalan offline.
 */

let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(value: boolean) {
  muted = value;
  if (value) stopScribble();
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

/**
 * Bacakan teks dan laporkan kata yang sedang dibaca (untuk sorot kata).
 * Mengembalikan fungsi untuk menghentikan.
 */
export function narrate(text: string, opts: { onWord?: (charIndex: number) => void; onEnd?: () => void; rate?: number } = {}) {
  if (muted || typeof window === "undefined" || !window.speechSynthesis) {
    opts.onEnd?.();
    return () => {};
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "id-ID";
  u.rate = opts.rate ?? 0.85;
  u.pitch = 1.15;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("id"));
  if (voice) u.voice = voice;
  let stopped = false;
  u.onboundary = (e) => {
    if (!stopped && e.name !== "sentence") opts.onWord?.(e.charIndex);
  };
  u.onend = () => {
    if (!stopped) opts.onEnd?.();
  };
  synth.speak(u);
  return () => {
    stopped = true;
    synth.cancel();
  };
}

export function stopSpeaking() {
  stopClip();
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

let clip: HTMLAudioElement | null = null;

/** Putar rekaman audio konten (menghentikan bacaan/rekaman sebelumnya). Mengembalikan fungsi berhenti. */
export function playClip(url: string, onEnd?: () => void) {
  stopClip();
  if (muted || typeof window === "undefined") {
    onEnd?.();
    return () => {};
  }
  window.speechSynthesis?.cancel();
  const a = new Audio(url);
  clip = a;
  let stopped = false;
  const end = () => {
    if (!stopped) onEnd?.();
  };
  a.onended = end;
  a.onerror = end;
  void a.play().catch(end);
  return () => {
    stopped = true;
    a.pause();
    if (clip === a) clip = null;
  };
}

export function stopClip() {
  clip?.pause();
  clip = null;
}

export function playUrl(url: string | undefined) {
  if (muted || !url || typeof window === "undefined") return;
  void new Audio(url).play().catch(() => {});
}

/* ───────────────────────── Suara coretan ───────────────────────── */

export type ScribbleKind = "pencil" | "crayon" | "marker" | "brush" | "eraser";

/** Karakter suara tiap alat: pita frekuensi derau + kekasaran */
const SCRIBBLE: Record<ScribbleKind, { type: BiquadFilterType; freq: number; q: number; gain: number; grit: number }> = {
  pencil: { type: "bandpass", freq: 3800, q: 1.4, gain: 0.5, grit: 0.25 }, // gesekan grafit, tipis & tajam
  crayon: { type: "bandpass", freq: 1700, q: 0.9, gain: 0.65, grit: 0.7 }, // kasar, bergerigi
  marker: { type: "bandpass", freq: 1100, q: 2.2, gain: 0.45, grit: 0.1 }, // licin, sedikit berdecit
  brush: { type: "lowpass", freq: 900, q: 0.7, gain: 0.55, grit: 0.05 }, // sapuan lembut
  eraser: { type: "bandpass", freq: 520, q: 1.1, gain: 0.7, grit: 0.45 }, // gosokan karet
};

let noiseBuf: AudioBuffer | null = null;
function noise(ac: AudioContext) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

let scribble: { src: AudioBufferSourceNode; gain: GainNode; grit: GainNode; lfo: OscillatorNode; peak: number; last: number } | null = null;

/** Mulai suara coretan saat jari/pena menyentuh kanvas */
export function startScribble(kind: ScribbleKind) {
  stopScribble();
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const cfg = SCRIBBLE[kind];
  const src = ac.createBufferSource();
  src.buffer = noise(ac);
  src.loop = true;
  src.playbackRate.value = 0.9 + Math.random() * 0.2;

  const filter = ac.createBiquadFilter();
  filter.type = cfg.type;
  filter.frequency.value = cfg.freq;
  filter.Q.value = cfg.q;

  // Kekasaran: modulasi amplitudo cepat supaya terdengar seperti tekstur kertas
  const grit = ac.createGain();
  grit.gain.value = 1 - cfg.grit / 2;
  const lfo = ac.createOscillator();
  lfo.type = "square";
  lfo.frequency.value = 28 + Math.random() * 14;
  const lfoDepth = ac.createGain();
  lfoDepth.gain.value = cfg.grit / 2;
  lfo.connect(lfoDepth).connect(grit.gain);

  const gain = ac.createGain();
  gain.gain.value = 0.0001;
  src.connect(filter).connect(grit).connect(gain).connect(ac.destination);
  src.start();
  lfo.start();
  scribble = { src, gain, grit, lfo, peak: cfg.gain * 0.22, last: 0 };
}

/** Perbarui volume mengikuti kecepatan goresan (px layar per ms) */
export function moveScribble(speed: number) {
  const ac = ctx;
  if (!scribble || !ac) return;
  const level = scribble.peak * Math.min(1, Math.max(0.15, speed / 1.2));
  scribble.gain.gain.setTargetAtTime(level, ac.currentTime, 0.03);
  scribble.last = ac.currentTime;
}

/** Diam sebentar saat pena berhenti bergerak tanpa diangkat */
export function idleScribble() {
  const ac = ctx;
  if (!scribble || !ac) return;
  scribble.gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05);
}

export function stopScribble() {
  const ac = ctx;
  if (!scribble || !ac) return;
  const s = scribble;
  scribble = null;
  s.gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.04);
  s.src.stop(ac.currentTime + 0.2);
  s.lfo.stop(ac.currentTime + 0.2);
}
