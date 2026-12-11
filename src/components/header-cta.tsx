"use client";

import { useAuth } from "@/lib/auth";
import { ButtonLink } from "./ui";

export function HeaderCta() {
  const { profile, loading } = useAuth();
  if (loading) return <span className="h-10 w-28" />;
  return profile ? (
    <ButtonLink href="/dunia">Buka aplikasi</ButtonLink>
  ) : (
    <>
      <ButtonLink href="/masuk" variant="ghost">Masuk</ButtonLink>
      <ButtonLink href="/masuk?mode=daftar">Daftar</ButtonLink>
    </>
  );
}
