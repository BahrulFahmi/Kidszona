import { KaryakuPage } from "@/components/karya";

export const metadata = { title: "Karyaku" };

export default function Page() {
  return <KaryakuPage />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
