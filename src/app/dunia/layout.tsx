import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";

// Area login: isi dirender di klien setelah sesi terbaca, jadi validasi instant-navigation dilewati.
export const instant = false;

export default function Layout({ children }: LayoutProps<"/dunia">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cloud" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
