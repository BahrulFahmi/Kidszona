import type { Engine } from "@/lib/types";

/**
 * Ilustrasi stiker (SVG) per jenis aktivitas, pengganti emoji yang tampil
 * berbeda-beda di tiap sistem operasi. Garis navy tebal + warna cerah.
 */
export type IconName = Engine | "home" | "gallery";

const N = "#1D3557";
const S = { stroke: N, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export function EngineIcon({ name, size = 48, className = "" }: { name: IconName | undefined; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden focusable="false">
      {ART[name ?? "drawing"] ?? ART.drawing}
    </svg>
  );
}

const ART: Record<IconName, React.ReactNode> = {
  coloring: (
    <g {...S}>
      <path d="M32 7C17 7 6 17 6 30c0 12 9 19 17 19 5 0 6-3 6-6 0-4 3-6 7-6h6c8 0 15-5 15-13C57 15 46 7 32 7Z" fill="#FFF3D6" />
      <circle cx="20" cy="26" r="5" fill="#FF5D8F" />
      <circle cx="30" cy="17" r="5" fill="#FFD166" />
      <circle cx="43" cy="19" r="5" fill="#2EC4B6" />
      <circle cx="47" cy="31" r="4.5" fill="#3A86FF" />
      <path d="M38 58 54 40l5 4-15 18c-2 2-6 1-6-4Z" fill="#FF8A3D" />
      <path d="m51 43 5 4" />
    </g>
  ),
  drawing: (
    <g {...S}>
      <rect x="7" y="10" width="40" height="46" rx="6" fill="#fff" transform="rotate(-6 27 33)" />
      <path d="M14 42c5-9 9-2 13-8s7-6 9-2" stroke="#FF5D8F" strokeWidth="3.5" fill="none" />
      <path d="M17 26c3-3 7-3 10 0" stroke="#2EC4B6" strokeWidth="3.5" fill="none" />
      <path d="m40 50 16-30 6 3-16 30-7 4Z" fill="#FFD166" />
      <path d="m56 20 2-4c1-2 4-1 5 1l-1 4" fill="#FF8A3D" />
      <path d="m39 50 7 3" />
    </g>
  ),
  writing: (
    <g {...S}>
      <rect x="8" y="8" width="44" height="50" rx="6" fill="#fff" />
      <path d="M8 18h44M16 8v50" stroke="#FF5D8F" strokeWidth="2.5" />
      <path d="M24 46 31 26l7 20M26.5 40h9" stroke="#8338EC" strokeWidth="4" fill="none" />
      <path d="m44 54 13-22 5 3-13 22-6 3Z" fill="#2EC4B6" />
    </g>
  ),
  story: (
    <g {...S}>
      <path d="M32 16c-7-5-16-6-25-4v40c9-2 18-1 25 4 7-5 16-6 25-4V12c-9-2-18-1-25 4Z" fill="#fff" />
      <path d="M32 16v40" />
      <path d="M7 12c9-2 18-1 25 4V56c-7-5-16-6-25-4Z" fill="#FFE3EC" />
      <path d="m44 22 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z" fill="#FFD166" strokeWidth="2.5" />
      <path d="M14 28h10M14 35h12M14 42h8" strokeWidth="2.5" />
    </g>
  ),
  flashcard: (
    <g {...S}>
      <rect x="14" y="6" width="40" height="50" rx="7" fill="#C9F2EE" transform="rotate(10 34 31)" />
      <rect x="8" y="9" width="40" height="50" rx="7" fill="#fff" />
      <path d="M28 27c-8-5-15 1-13 10 2 8 7 13 13 11 6 2 11-3 13-11 2-9-5-15-13-10Z" fill="#FF5D8F" />
      <path d="M28 27c0-4 2-7 5-8" fill="none" />
      <path d="M30 22c3-4 8-4 9-1-3 2-6 3-9 1Z" fill="#52B788" strokeWidth="2.5" />
    </g>
  ),
  puzzle: (
    <g {...S}>
      <path
        d="M10 18h12a6 6 0 1 1 10 0h12v12a6 6 0 1 1 0 10v14H32a6 6 0 1 0-10 0H10V40a6 6 0 1 0 0-10Z"
        fill="#52B788"
        transform="rotate(-8 32 34)"
      />
      <circle cx="24" cy="34" r="2.5" fill={N} stroke="none" />
      <circle cx="34" cy="32" r="2.5" fill={N} stroke="none" />
      <path d="M25 42c3 2 6 2 9-1" fill="none" />
    </g>
  ),
  memory: (
    <g {...S}>
      <rect x="6" y="14" width="28" height="38" rx="6" fill="#3A86FF" transform="rotate(-10 20 33)" />
      <path d="M16 28c0-4 3-6 6-6s5 2 5 5c0 4-5 4-5 8M22 41v.5" stroke="#fff" strokeWidth="3.5" fill="none" transform="rotate(-10 20 33)" />
      <rect x="30" y="12" width="28" height="38" rx="6" fill="#fff" transform="rotate(8 44 31)" />
      <path d="m44 21 3 6 6.5 1-4.7 4.6 1.1 6.4L44 36l-5.9 3 1.1-6.4-4.7-4.6 6.5-1Z" fill="#FFD166" strokeWidth="2.5" transform="rotate(8 44 31)" />
    </g>
  ),
  home: (
    <g {...S}>
      <path d="M8 30 32 9l24 21" fill="none" />
      <path d="M14 26v28h36V26L32 11Z" fill="#FFD166" />
      <path d="M8 30 32 9l24 21-4 4-20-17-20 17Z" fill="#FF5D8F" />
      <rect x="26" y="38" width="12" height="16" rx="2" fill="#FF8A3D" />
    </g>
  ),
  gallery: (
    <g {...S}>
      <rect x="6" y="10" width="52" height="44" rx="6" fill="#FF8A3D" />
      <rect x="13" y="17" width="38" height="30" rx="3" fill="#C9F2EE" />
      <circle cx="41" cy="25" r="4" fill="#FFD166" strokeWidth="2.5" />
      <path d="m13 43 11-12 9 9 5-5 13 12H13Z" fill="#52B788" strokeWidth="2.5" />
    </g>
  ),
};
