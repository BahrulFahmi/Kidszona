import { CategoryAdmin } from "@/components/admin/category-admin";

export const metadata = { title: "Kategori menu" };

export default function Page() {
  return <CategoryAdmin />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
