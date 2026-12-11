"use client";

import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { Button, inputCls } from "./ui";

const HOLD_MS = 3000;

/** Verifikasi orang tua: tahan tombol 3 detik ATAU jawab soal perkalian. */
export function ParentalGate({ onPass, title = "Khusus orang tua", description }: { onPass: () => void; title?: string; description?: string }) {
  const [mode, setMode] = useState<"hold" | "math">("hold");
  const [progress, setProgress] = useState(0);
  const holdStart = useRef<number | null>(null);
  const raf = useRef(0);
  const [question, setQuestion] = useState<[number, number] | null>(null);
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(false);

  const newQuestion = () => setQuestion([6 + Math.floor(Math.random() * 7), 3 + Math.floor(Math.random() * 7)]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const beginHold = () => {
    holdStart.current = performance.now();
    const tick = (t: number) => {
      if (holdStart.current === null) return;
      const p = Math.min(1, (t - holdStart.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        holdStart.current = null;
        onPass();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const endHold = () => {
    holdStart.current = null;
    cancelAnimationFrame(raf.current);
    setProgress(0);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question) return;
    if (Number(answer) === question[0] * question[1]) onPass();
    else {
      setWrong(true);
      setAnswer("");
      newQuestion();
    }
  };

  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl border border-line bg-white p-6 text-center shadow-sm">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-mist text-navy">
        <Lock size={22} />
      </span>
      <h2 className="mt-3 font-display text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description ?? (mode === "hold" ? "Tekan dan tahan tombol selama 3 detik." : "Jawab soal berikut untuk melanjutkan.")}</p>

      {mode === "hold" ? (
        <>
          <button
            type="button"
            onPointerDown={beginHold}
            onPointerUp={endHold}
            onPointerLeave={endHold}
            onPointerCancel={endHold}
            onContextMenu={(e) => e.preventDefault()}
            className="no-select relative mt-5 h-12 w-full cursor-pointer touch-none overflow-hidden rounded-xl bg-navy font-bold text-white"
          >
            <span className="absolute inset-y-0 left-0 bg-tangerine transition-none" style={{ width: `${progress * 100}%` }} />
            <span className="relative">{progress > 0 ? `Tahan… ${Math.ceil(3 - progress * 3)}` : "Tahan untuk membuka"}</span>
          </button>
          <button
            type="button"
            className="mt-3 cursor-pointer text-sm font-bold text-muted hover:text-navy"
            onClick={() => {
              setMode("math");
              newQuestion();
            }}
          >
            Gunakan soal perkalian
          </button>
        </>
      ) : (
        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          {question && (
            <p className="font-display text-3xl font-semibold">
              {question[0]} × {question[1]} = ?
            </p>
          )}
          <input
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value.replace(/\D/g, ""));
              setWrong(false);
            }}
            aria-label="Jawaban"
            className={`${inputCls} text-center text-lg font-bold`}
          />
          {wrong && <p className="text-sm font-bold text-red-600">Belum tepat, coba soal baru.</p>}
          <Button type="submit">Buka</Button>
          <button type="button" className="cursor-pointer text-sm font-bold text-muted hover:text-navy" onClick={() => setMode("hold")}>
            Tahan tombol saja
          </button>
        </form>
      )}
    </div>
  );
}
