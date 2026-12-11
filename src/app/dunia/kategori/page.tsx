import { CategoryView } from "@/components/category-view";

export const metadata = { title: "Aktivitas" };

export default function Page() {
  return <CategoryView />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
