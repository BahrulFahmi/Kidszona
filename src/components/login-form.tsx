"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, FlaskConical, Lock, Mail, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { demoSignInAs, repo } from "@/lib/repo";
import { HeroDemo } from "./landing/hero-demo";
import { Button, Field, Logo, inputCls } from "./ui";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function LoginForm() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [next, setNext] = useState("/dunia");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Baca ?mode=, ?next=, ?error= setelah mount (aman untuk prerender)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const n = q.get("next");
    queueMicrotask(() => {
      if (q.get("mode") === "daftar") setMode("daftar");
      if (n && n.startsWith("/") && !n.startsWith("//")) setNext(n);
      if (q.get("error")) setError("Login gagal. Silakan coba lagi.");
    });
  }, []);

  useEffect(() => {
    if (!loading && profile) router.replace(next);
  }, [loading, profile, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "masuk") {
        await repo.signInWithPassword(email, password);
      } else {
        if (!consent) throw new Error("Centang persetujuan orang tua terlebih dahulu.");
        if (password.length < 8) throw new Error("Kata sandi minimal 8 karakter.");
        const { needsConfirm } = await repo.signUp(email, password, name);
        if (needsConfirm) setInfo("Cek email Anda untuk mengonfirmasi akun, lalu masuk.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    if (mode === "daftar" && !consent) {
      setError("Centang persetujuan orang tua terlebih dahulu.");
      return;
    }
    try {
      await repo.signInWithGoogle(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login Google gagal.");
    }
  };

  return (
    <main className="relative grid min-h-screen flex-1 overflow-x-clip lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <span className="pointer-events-none absolute -left-24 top-10 -z-10 h-80 w-80 rounded-full bg-tangerine/20 blur-3xl" aria-hidden />
      <span className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-96 w-96 rounded-full bg-turquoise/20 blur-3xl" aria-hidden />
      <aside className="relative hidden flex-col p-10 lg:flex">
        <div className="self-start">
          <Logo />
        </div>
        <div className="my-auto py-6">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-navy bg-buttercup px-3.5 py-1 font-display text-sm font-semibold shadow-[0_3px_0_var(--color-navy)]">
            ✨ Untuk anak 3–9 tahun
          </span>
          <h2 className="mt-4 max-w-md font-display text-4xl font-semibold leading-tight">Tempat anak berkreasi dengan aman setiap hari.</h2>
          <div className="mt-6 max-w-[400px]">
            <HeroDemo />
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
            {["Tanpa iklan", "Tanpa obrolan", "Kontrol orang tua"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-mint text-white">
                  <Check size={13} strokeWidth={3.5} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="flex items-center justify-center p-4 sm:p-6">
        <div className="chunk w-full max-w-md rounded-[32px] p-6 sm:p-8">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>
          <span className="text-4xl" aria-hidden>
            {mode === "masuk" ? "👋" : "🎉"}
          </span>
          <h1 className="mt-2 font-display text-3xl font-semibold">{mode === "masuk" ? "Masuk ke akun" : "Buat akun orang tua"}</h1>
          <p className="mt-1 text-sm text-muted">
            {mode === "masuk" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
            <button type="button" className="cursor-pointer font-bold text-tangerine hover:underline" onClick={() => setMode(mode === "masuk" ? "daftar" : "masuk")}>
              {mode === "masuk" ? "Daftar gratis" : "Masuk"}
            </button>
          </p>

          <button type="button" className="btn3d btn-white mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-base" onClick={google}>
            <GoogleIcon /> Lanjutkan dengan Google
          </button>

          <div className="my-5 flex items-center gap-3 text-xs font-bold uppercase text-muted">
            <span className="h-px flex-1 bg-line" /> atau email <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4">
            {mode === "daftar" && (
              <Field label="Nama orang tua">
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-4 text-muted" />
                  <input required value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} h-12 rounded-2xl border-2 pl-10 text-base`} placeholder="Nama Anda" autoComplete="name" />
                </div>
              </Field>
            )}
            <Field label="Email">
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-4 text-muted" />
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} h-12 rounded-2xl border-2 pl-10 text-base`} placeholder="nama@email.com" autoComplete="email" />
              </div>
            </Field>
            <Field label="Kata sandi">
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-4 text-muted" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} h-12 rounded-2xl border-2 pl-10 text-base`}
                  placeholder={mode === "daftar" ? "Minimal 8 karakter" : "••••••••"}
                  autoComplete={mode === "masuk" ? "current-password" : "new-password"}
                />
              </div>
            </Field>
            {mode === "daftar" && (
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-navy/15 bg-[#FFF6E5] p-3 text-sm leading-snug">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[#FF8A3D]"
                />
                <span>
                  Saya orang tua/wali berusia 18 tahun ke atas, dan menyetujui{" "}
                  <Link href="/syarat" target="_blank" className="font-bold text-tangerine hover:underline">
                    Syarat Layanan
                  </Link>{" "}
                  serta{" "}
                  <Link href="/privasi" target="_blank" className="font-bold text-tangerine hover:underline">
                    Kebijakan Privasi
                  </Link>
                  , termasuk pemrosesan data akun saya untuk penggunaan anak saya.
                </span>
              </label>
            )}
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
            {info && <p className="rounded-lg bg-mint/10 px-3 py-2 text-sm font-semibold text-mint">{info}</p>}
            <button
              type="submit"
              disabled={busy || (mode === "daftar" && !consent)}
              className="btn3d btn-orange inline-flex h-13 items-center justify-center rounded-2xl text-lg disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Buat akun"}
            </button>
          </form>

          {repo.mode === "demo" && (
            <div className="mt-6 rounded-xl border border-dashed border-turquoise/60 bg-mist p-4">
              <p className="flex items-center gap-2 text-sm font-bold">
                <FlaskConical size={16} className="text-turquoise" /> Mode demo (Supabase belum dihubungkan)
              </p>
              <p className="mt-1 text-xs text-muted">Data disimpan di browser ini. Login Google & email disimulasikan.</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => demoSignInAs("demo-parent")}>Masuk sebagai orang tua</Button>
                <Button size="sm" variant="secondary" onClick={() => demoSignInAs("demo-admin")}>Masuk sebagai admin</Button>
              </div>
            </div>
          )}
          <p className="mt-6 text-xs text-muted">
            Akun dibuat untuk orang tua; anak bermain di bawah akun Anda. Baca{" "}
            <Link href="/syarat" className="font-bold underline hover:text-navy">
              Syarat Layanan
            </Link>{" "}
            dan{" "}
            <Link href="/privasi" className="font-bold underline hover:text-navy">
              Kebijakan Privasi
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
