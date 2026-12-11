import {
  Apple,
  BookHeart,
  BookOpen,
  Bus,
  Leaf,
  PawPrint,
  Brush,
  Calculator,
  Gamepad2,
  Layers,
  Music,
  Palette,
  PenLine,
  Puzzle,
  Shapes,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";

/** Ikon yang bisa dipilih admin untuk kategori */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Brush,
  Palette,
  PenLine,
  Layers,
  Puzzle,
  Shapes,
  BookOpen,
  Music,
  Calculator,
  Gamepad2,
  Star,
  Sparkles,
  BookHeart,
  PawPrint,
  Apple,
  Leaf,
  Bus,
};

export function CategoryIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const Icon = CATEGORY_ICONS[name] ?? Sparkles;
  return <Icon size={size} className={className} />;
}
