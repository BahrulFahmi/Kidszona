import { ParentPanel } from "@/components/parent-panel";

export const metadata = { title: "Panel Orang Tua" };

export default function Page() {
  return <ParentPanel />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
