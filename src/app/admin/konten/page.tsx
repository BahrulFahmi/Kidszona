import { ContentAdmin } from "@/components/admin/content-admin";

export const metadata = { title: "Konten" };

export default function Page() {
  return <ContentAdmin />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
