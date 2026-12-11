import { AdminOverview } from "@/components/admin/overview";

export const metadata = { title: "Ringkasan" };

export default function Page() {
  return <AdminOverview />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
