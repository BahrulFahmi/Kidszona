import { KidHome } from "@/components/kid-home";

export const metadata = { title: "Beranda" };

export default function Page() {
  return <KidHome />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
