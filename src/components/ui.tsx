"use client";

import Link from "next/link";
import { forwardRef } from "react";
import { FileText, X } from "lucide-react";
import { GuardedLink } from "@/lib/confirm";
import { isPdf, useImageUrl } from "@/lib/media";
import { play } from "@/lib/sound";

/* ───────── Tombol ───────── */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";
type Size = "sm" | "md" | "lg";

const VARIANT: Record<Variant, string> = {
  primary: "btn-primary-grad text-white hover:brightness-105",
  accent: "bg-gradient-to-b from-[#3DD6C8] to-turquoise text-white shadow-[0_6px_16px_-6px_rgba(46,196,182,.7),inset_0_1px_0_rgba(255,255,255,.35)] hover:brightness-105",
  secondary: "bg-white text-navy border border-line shadow-[0_1px_2px_rgba(29,53,87,.06),0_4px_12px_-6px_rgba(29,53,87,.18)] hover:bg-mist",
  ghost: "text-navy hover:bg-mist",
  danger: "bg-white text-red-600 border border-red-200 shadow-sm hover:bg-red-50",
};
const SIZE: Record<Size, string> = {
  sm: "h-8 px-3 text-sm gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2 rounded-xl",
};

export function btn(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `inline-flex items-center justify-center font-bold transition active:scale-[.97] disabled:pointer-events-none disabled:opacity-50 cursor-pointer ${VARIANT[variant]} ${SIZE[size]} ${extra}`;
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  sfx?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", sfx = false, className = "", onClick, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      onClick={(e) => {
        if (sfx) play("pop");
        onClick?.(e);
      }}
      className={btn(variant, size, className)}
      {...rest}
    />
  );
});

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={btn(variant, size, className)}>
      {children}
    </Link>
  );
}

/* ───────── Form ───────── */

export const inputCls =
  "h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-navy outline-none transition placeholder:text-muted focus:border-tangerine focus:ring-4 focus:ring-tangerine/15";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

/* ───────── Panel & lencana ───────── */

export function Panel({ title, description, actions, children, className = "" }: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`surface rounded-2xl p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="font-display text-lg font-semibold">{title}</h2>}
            {description && <p className="text-sm text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const BADGE = {
  new: "bg-buttercup text-navy",
  premium: "bg-navy text-buttercup",
  muted: "bg-mist text-navy",
  success: "bg-mint/15 text-mint",
  warn: "bg-tangerine/15 text-tangerine-600",
} as const;

export function Badge({ tone = "muted", children, className = "" }: { tone?: keyof typeof BADGE; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${BADGE[tone]} ${className}`}>{children}</span>;
}

/* ───────── Modal ───────── */

export function Modal({ open, onClose, title, children, width = "max-w-lg" }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/45 p-3 backdrop-blur-[2px] sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {/* Tinggi dibatasi layar: judul selalu terlihat, isi bergulir di dalam */}
      <div role="dialog" aria-modal aria-label={title} className={`flex max-h-full w-full ${width} animate-[pop_.18s_ease-out] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/5`}>
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-3">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg hover:bg-mist">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
      </div>
    </div>
  );
}

/** Gambar mini: URL gambar/data-URL, PDF (halaman pertama), atau emoji */
export function Thumb({ src, className = "", alt = "" }: { src: string; className?: string; alt?: string }) {
  if (isPdf(src)) return <PdfThumb src={src} className={className} alt={alt} />;
  if (/^(https?:|data:|\/)/.test(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`object-contain ${className}`} draggable={false} />;
  }
  return (
    <span aria-hidden className={`grid place-items-center ${className}`}>
      {src}
    </span>
  );
}

function PdfThumb({ src, className, alt }: { src: string; className: string; alt: string }) {
  const { url, error } = useImageUrl(src, 480);
  if (!url) {
    return (
      <span aria-hidden className={`grid place-items-center text-muted ${className}`}>
        {error ? <FileText size={28} /> : <Spinner />}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={`object-contain ${className}`} draggable={false} />;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <GuardedLink href="/" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-tangerine to-berry text-lg text-white shadow-[0_6px_14px_-4px_rgba(255,93,143,.6),inset_0_1px_0_rgba(255,255,255,.4)]" aria-hidden>
        ✦
      </span>
      {!compact && (
        <span className="font-display text-lg font-semibold leading-none">
          Dunia Main<span className="text-tangerine"> & </span>Kreasi
        </span>
      )}
    </GuardedLink>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-line border-t-tangerine ${className}`} aria-label="Memuat" />;
}
