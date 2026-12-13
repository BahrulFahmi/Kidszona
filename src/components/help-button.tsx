"use client";

import { useState } from "react";
import Link from "next/link";
import { HelpCircle, Mail, MessageCircle } from "lucide-react";
import { FAQ } from "@/lib/faq";
import { LEGAL } from "@/lib/legal";
import { Modal } from "./ui";

/** Tombol Bantuan: pertanyaan umum + kontak (WhatsApp/email bila diatur) */
export function HelpButton({ floating = false, className = "" }: { floating?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const wa = LEGAL.whatsapp ? `https://wa.me/${LEGAL.whatsapp}?text=${encodeURIComponent("Halo Kidszona, saya butuh bantuan.")}` : "";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          floating
            ? `fixed bottom-4 right-4 z-40 inline-flex h-12 w-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-navy font-bold sm:bottom-5 sm:right-5 sm:w-auto sm:px-5 text-white shadow-[0_12px_28px_-10px_rgba(29,53,87,.8)] transition hover:-translate-y-0.5 ${className}`
            : `inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-mist ${className}`
        }
      >
        <HelpCircle size={floating ? 22 : 16} /> <span className={floating ? "sr-only sm:not-sr-only" : ""}>Bantuan</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Bantuan" width="max-w-xl">
        <div className="space-y-4">
          {(wa || LEGAL.contactEmail) && (
            <div className="flex flex-wrap gap-2">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#25D366] px-4 font-bold text-white hover:brightness-95">
                  <MessageCircle size={18} /> Chat WhatsApp
                </a>
              )}
              {LEGAL.contactEmail && (
                <a href={`mailto:${LEGAL.contactEmail}`} className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 font-bold hover:bg-mist">
                  <Mail size={18} /> {LEGAL.contactEmail}
                </a>
              )}
            </div>
          )}
          <div className="space-y-2">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-xl border border-line bg-white px-4 py-3 open:bg-mist/40">
                <summary className="cursor-pointer list-none font-bold marker:hidden">
                  <span className="mr-2 inline-block text-tangerine transition group-open:rotate-90">›</span>
                  {f.q}
                </summary>
                <p className="mt-2 pl-4 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="text-xs text-muted">
            Lihat juga{" "}
            <Link href="/privasi" className="font-bold underline">
              Kebijakan Privasi
            </Link>{" "}
            dan{" "}
            <Link href="/syarat" className="font-bold underline">
              Syarat Layanan
            </Link>
            .
          </p>
        </div>
      </Modal>
    </>
  );
}
