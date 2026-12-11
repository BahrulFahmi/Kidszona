import { AdminShell } from "@/components/admin/admin-shell";

export const metadata = { title: { default: "Admin", template: "%s · Admin Dunia Main & Kreasi" } };

// Area login: isi dirender di klien setelah sesi terbaca, jadi validasi instant-navigation dilewati.
export const instant = false;

export default function Layout({ children }: LayoutProps<"/admin">) {
  return <AdminShell>{children}</AdminShell>;
}
