import { UserAdmin } from "@/components/admin/user-admin";

export const metadata = { title: "Pengguna" };

export default function Page() {
  return <UserAdmin />;
}

// Halaman khusus login, dirender di klien.
export const instant = false;
