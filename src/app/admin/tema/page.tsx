import { ThemeAdmin } from "@/components/admin/theme-admin";

export const metadata = { title: "Tema mingguan" };

export default function Page() {
  return <ThemeAdmin />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
