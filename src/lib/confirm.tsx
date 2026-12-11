"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, LogOut, Save } from "lucide-react";

/* ───────────────────────── Dialog konfirmasi umum ───────────────────────── */

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  /** Hanya satu tombol (pemberitahuan) */
  notice?: boolean;
}

/* ───────────────────────── Penjaga keluar aktivitas ───────────────────────── */

interface Guard {
  /** Anak sudah mengerjakan sesuatu di aktivitas ini */
  worked: boolean;
  /** Ada perubahan yang belum disimpan */
  dirty: boolean;
  save?: () => Promise<void>;
}

/** Aktivitas yang sedang terbuka mendaftarkan status "ada perubahan belum disimpan" di sini. */
const guardRef: { current: Guard | null } = { current: null };

interface Ctx {
  confirm: (o: ConfirmOptions) => Promise<boolean>;
  /** Pemberitahuan satu tombol, mis. pesan error */
  notify: (title: string, message?: string) => Promise<void>;
  /** Pindah halaman; bila ada karya belum tersimpan, tanya dulu */
  leaveTo: (href: string) => void;
  /** Jalankan aksi keluar (mis. logout) setelah memastikan karya aman */
  guardAction: (action: () => void | Promise<void>) => Promise<boolean>;
  /** Keluar dari akun dengan konfirmasi */
  confirmSignOut: (signOut: () => Promise<void>) => Promise<boolean>;
}

const ConfirmContext = createContext<Ctx | null>(null);

type Pending =
  | { kind: "confirm"; opts: ConfirmOptions; resolve: (v: boolean) => void }
  | { kind: "leave"; dirty: boolean; resolve: (v: "save" | "discard" | "cancel") => void };

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pending, setPending] = useState<Pending | null>(null);
  const [saving, setSaving] = useState(false);

  const confirm = useCallback((opts: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ kind: "confirm", opts, resolve })), []);

  const notify = useCallback(
    async (title: string, message?: string) => {
      await confirm({ title, message, notice: true, confirmLabel: "Mengerti", tone: "danger" });
    },
    [confirm],
  );

  const askLeave = useCallback(
    (dirty: boolean) => new Promise<"save" | "discard" | "cancel">((resolve) => setPending({ kind: "leave", dirty, resolve })),
    [],
  );

  // Belum mengerjakan apa pun → langsung keluar tanpa bertanya
  const guardAction = useCallback(
    async (action: () => void | Promise<void>) => {
      const g = guardRef.current;
      if (g?.worked && g.save) {
        const choice = await askLeave(g.dirty);
        if (choice === "cancel") return false;
        if (choice === "save") {
          setSaving(true);
          try {
            await g.save();
          } catch {
            setSaving(false);
            return false;
          }
          setSaving(false);
        }
        guardRef.current = null;
      } else if (g?.worked) {
        const ok = await confirm({
          title: "Keluar dari permainan?",
          message: "Permainan yang sedang berjalan akan dimulai dari awal lagi nanti.",
          confirmLabel: "Ya, keluar",
          cancelLabel: "Lanjut main",
        });
        if (!ok) return false;
        guardRef.current = null;
      }
      await action();
      return true;
    },
    [askLeave, confirm],
  );

  const leaveTo = useCallback((href: string) => void guardAction(() => router.push(href)), [guardAction, router]);

  const confirmSignOut = useCallback(
    async (signOut: () => Promise<void>) => {
      const ok = await confirm({
        title: "Keluar dari akun?",
        message: "Kamu perlu masuk lagi untuk bermain. Karya yang sudah disimpan tetap aman di perangkat ini.",
        confirmLabel: "Ya, keluar",
        tone: "danger",
      });
      if (!ok) return false;
      return guardAction(async () => {
        await signOut();
        router.replace("/masuk");
      });
    },
    [confirm, guardAction, router],
  );

  const close = () => setPending(null);

  return (
    <ConfirmContext.Provider value={{ confirm, notify, leaveTo, guardAction, confirmSignOut }}>
      {children}
      {pending && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-navy/45 p-4 backdrop-blur-[2px]" role="alertdialog" aria-modal>
          <div className="w-full max-w-sm animate-[pop_.18s_ease-out] rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-black/5">
            {pending.kind === "confirm" ? (
              <>
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${pending.opts.tone === "danger" ? "bg-red-50 text-red-600" : "bg-tangerine/10 text-tangerine-600"}`}>
                  {pending.opts.tone === "danger" ? <AlertTriangle size={22} /> : <LogOut size={22} />}
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold">{pending.opts.title}</h2>
                {pending.opts.message && <p className="mt-1 text-sm text-muted">{pending.opts.message}</p>}
                <div className="mt-6 flex gap-2">
                  {!pending.opts.notice && (
                    <button type="button" autoFocus onClick={() => { pending.resolve(false); close(); }} className="h-11 flex-1 cursor-pointer rounded-xl border border-line bg-white text-sm font-bold hover:bg-mist">
                      {pending.opts.cancelLabel ?? "Batal"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => { pending.resolve(true); close(); }}
                    className={`h-11 flex-1 cursor-pointer rounded-xl text-sm font-bold text-white shadow-md ${pending.opts.tone === "danger" ? "bg-gradient-to-b from-red-500 to-red-600" : "btn-primary-grad"}`}
                  >
                    {pending.opts.confirmLabel ?? "Ya, lanjutkan"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-buttercup/30 text-navy">
                  <Save size={22} />
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold">{pending.dirty ? "Karyamu belum disimpan" : "Mau keluar?"}</h2>
                <p className="mt-1 text-sm text-muted">
                  {pending.dirty
                    ? "Simpan dulu supaya bisa dilanjutkan nanti dari menu Karyaku."
                    : "Karyamu sudah tersimpan. Simpan sekali lagi atau langsung keluar."}
                </p>
                <div className="mt-6 flex flex-col gap-2">
                  <button type="button" disabled={saving} onClick={() => { pending.resolve("save"); close(); }} className="btn-primary-grad h-11 cursor-pointer rounded-xl text-sm font-bold text-white shadow-md">
                    {saving ? "Menyimpan…" : "Simpan & keluar"}
                  </button>
                  <button type="button" onClick={() => { pending.resolve("discard"); close(); }} className="h-11 cursor-pointer rounded-xl border border-red-200 bg-white text-sm font-bold text-red-600 hover:bg-red-50">
                    {pending.dirty ? "Keluar tanpa menyimpan" : "Keluar saja"}
                  </button>
                  <button type="button" autoFocus onClick={() => { pending.resolve("cancel"); close(); }} className="h-11 cursor-pointer rounded-xl text-sm font-bold text-muted hover:bg-mist">
                    Lanjut berkarya
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): Ctx {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm harus di dalam ConfirmProvider");
  return ctx;
}

/**
 * Tandai halaman sebagai aktivitas yang sedang dimainkan: setiap pindah halaman/keluar
 * akan dikonfirmasi. `dirty` + `save` memunculkan pilihan simpan karya.
 */
export function useLeaveGuard({ worked = false, dirty = false, save }: { worked?: boolean; dirty?: boolean; save?: () => Promise<void> } = {}) {
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(() => {
    const guard: Guard = { worked: worked || dirty, dirty, save: saveRef.current ? () => saveRef.current!() : undefined };
    guardRef.current = guard;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (guard.dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      if (guardRef.current === guard) guardRef.current = null;
    };
  }, [worked, dirty]);
}

/** Link yang menanyakan dulu bila ada karya belum disimpan */
export function GuardedLink({ href, onClick, ...rest }: React.ComponentProps<typeof Link> & { href: string }) {
  const { leaveTo } = useConfirm();
  return (
    <Link
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (guardRef.current?.worked) {
          e.preventDefault();
          leaveTo(href);
        }
      }}
      {...rest}
    />
  );
}
