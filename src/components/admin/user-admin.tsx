"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useConfirm } from "@/lib/confirm";
import { repo, type UserPatch } from "@/lib/repo";
import type { Plan, Profile, Role } from "@/lib/types";
import { Avatar } from "../app-shell";
import { Spinner, inputCls } from "../ui";
import { PageHeader } from "./admin-shell";
import { useAdminData } from "./admin-utils";

const loadUsers = () => repo.listUsers();

export function UserAdmin() {
  const { data, error, reload } = useAdminData(loadUsers);
  const { profile: me, refresh } = useAuth();
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const { confirm, notify } = useConfirm();

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <Spinner />;

  const patch = async (u: Profile, p: UserPatch) => {
    if (
      p.role === "parent" &&
      u.id === me?.id &&
      !(await confirm({ title: "Cabut hak admin Anda sendiri?", message: "Anda akan langsung kehilangan akses ke Panel Admin.", confirmLabel: "Cabut", tone: "danger" }))
    )
      return;
    setSaving(u.id);
    try {
      await repo.updateUser(u.id, p);
      reload();
      if (u.id === me?.id) await refresh();
    } catch (e) {
      await notify("Gagal menyimpan", e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(null);
    }
  };

  const rows = data.filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <PageHeader title="Pengguna" description="Kelola peran admin dan paket langganan keluarga." />
      <div className="relative mb-4 w-full sm:w-72">
        <Search size={16} className="absolute left-3 top-3 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama atau email…" className={`${inputCls} pl-9`} />
      </div>
      <ul className="grid gap-3 md:hidden">
        {rows.map((u) => (
          <li key={u.id} className={`surface rounded-2xl p-3 ${saving === u.id ? "opacity-50" : ""}`}>
            <div className="flex items-center gap-3">
              <Avatar profile={u} size={40} />
              <div className="min-w-0">
                <p className="truncate font-bold">{u.full_name || "—"}</p>
                <p className="truncate text-xs text-muted">{u.email}</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <label className="text-xs font-bold text-muted">
                Peran
                <select value={u.role} onChange={(e) => patch(u, { role: e.target.value as Role })} className={`${inputCls} mt-1 h-10`}>
                  <option value="parent">Orang tua</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label className="text-xs font-bold text-muted">
                Paket
                <select value={planValue(u)} onChange={(e) => patch(u, planPatch(e.target.value))} className={`${inputCls} mt-1 h-10`}>
                  <option value="free">Gratis</option>
                  <option value="monthly">Premium Bulanan</option>
                  <option value="yearly">Premium Tahunan</option>
                </select>
              </label>
              {u.plan === "premium" && (
                <label className="col-span-2 text-xs font-bold text-muted">
                  Premium sampai
                  <input
                    type="date"
                    value={u.premium_until ? u.premium_until.slice(0, 10) : ""}
                    onChange={(e) => patch(u, { premium_until: e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null })}
                    className={`${inputCls} mt-1 h-10`}
                  />
                </label>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto surface rounded-2xl md:block">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line bg-mist/60 text-left text-xs font-extrabold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">Pengguna</th>
              <th className="px-4 py-3">Peran</th>
              <th className="px-4 py-3">Paket</th>
              <th className="px-4 py-3">Premium sampai</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((u) => (
              <tr key={u.id} className={saving === u.id ? "opacity-50" : ""}>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <Avatar profile={u} size={34} />
                    <div className="min-w-0">
                      <p className="truncate font-bold">{u.full_name || "—"}</p>
                      <p className="truncate text-xs text-muted">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <select value={u.role} onChange={(e) => patch(u, { role: e.target.value as Role })} className={`${inputCls} h-9 w-32`} aria-label="Peran">
                    <option value="parent">Orang tua</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="px-4 py-2.5">
                  <select value={planValue(u)} onChange={(e) => patch(u, planPatch(e.target.value))} className={`${inputCls} h-9 w-44`} aria-label="Paket">
                    <option value="free">Gratis</option>
                    <option value="monthly">Premium Bulanan</option>
                    <option value="yearly">Premium Tahunan</option>
                  </select>
                </td>
                <td className="px-4 py-2.5">
                  <input
                    type="date"
                    value={u.premium_until ? u.premium_until.slice(0, 10) : ""}
                    onChange={(e) => patch(u, { premium_until: e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null })}
                    disabled={u.plan !== "premium"}
                    className={`${inputCls} h-9 w-40 disabled:opacity-40`}
                    aria-label="Premium berlaku sampai"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">Kosongkan tanggal untuk Premium tanpa batas waktu. Perubahan peran dan paket hanya bisa dilakukan admin (dijaga di database).</p>
    </>
  );
}

/** Pilihan paket admin: plan + siklus tagihan */
function planValue(u: Profile) {
  return u.plan !== "premium" ? "free" : u.billing === "yearly" ? "yearly" : "monthly";
}
function planPatch(v: string): UserPatch {
  if (v === "free") return { plan: "free" as Plan, billing: "monthly" };
  return { plan: "premium" as Plan, billing: v === "yearly" ? "yearly" : "monthly" };
}
