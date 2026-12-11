"use client";

import { getSupabase, supabaseConfigured } from "./supabase/client";
import { SAMPLE_ACTIVITIES, SAMPLE_CATEGORIES, SAMPLE_THEMES } from "./sample-data";
import {
  isPremiumProfile,
  type Activity,
  type ActivityCard,
  type CategoryRow,
  type Profile,
  type Theme,
} from "./types";

export type ActivityInput = Omit<Activity, "id" | "created_at"> & { id?: string };
export type UserPatch = Partial<Pick<Profile, "role" | "plan" | "premium_until">>;

/**
 * Satu antarmuka data untuk seluruh aplikasi.
 * - mode "supabase": data & login nyata, keamanan ditegakkan RLS di database.
 * - mode "demo": tanpa Supabase, disimpan di localStorage untuk mencoba UI.
 */
export interface Repo {
  mode: "supabase" | "demo";
  getProfile(): Promise<Profile | null>;
  onAuthChange(cb: () => void): () => void;
  signInWithGoogle(next: string): Promise<void>;
  signInWithPassword(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, name: string): Promise<{ needsConfirm: boolean }>;
  signOut(): Promise<void>;
  updateMyName(name: string): Promise<void>;

  listCategories(includeInactive?: boolean): Promise<CategoryRow[]>;
  listThemes(includeScheduled?: boolean): Promise<Theme[]>;
  listCards(): Promise<ActivityCard[]>;
  getActivity(id: string): Promise<Activity | null>;

  adminListActivities(): Promise<Activity[]>;
  saveActivity(a: ActivityInput): Promise<void>;
  deleteActivity(id: string): Promise<void>;
  saveCategory(c: CategoryRow, originalSlug?: string): Promise<void>;
  deleteCategory(slug: string): Promise<void>;
  saveTheme(t: Theme, originalSlug?: string): Promise<void>;
  deleteTheme(slug: string): Promise<void>;
  uploadFile(file: File, folder: string): Promise<string>;
  listUsers(): Promise<Profile[]>;
  updateUser(id: string, patch: UserPatch): Promise<void>;
}

const byPublishDesc = (a: { publish_at: string }, b: { publish_at: string }) =>
  Date.parse(b.publish_at) - Date.parse(a.publish_at);
const bySort = (a: CategoryRow, b: CategoryRow) => a.sort_order - b.sort_order || a.name.localeCompare(b.name);

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/* ───────────────────────── Supabase ───────────────────────── */

const supabaseRepo: Repo = {
  mode: "supabase",

  async getProfile() {
    const db = getSupabase();
    const { data } = await db.auth.getUser();
    if (!data.user) return null;
    const res = await db.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
    if (res.data) return res.data as Profile;
    // Profil belum terbentuk (trigger belum jalan): pakai data akun
    return {
      id: data.user.id,
      email: data.user.email ?? null,
      full_name: (data.user.user_metadata?.full_name as string) ?? null,
      avatar_url: (data.user.user_metadata?.avatar_url as string) ?? null,
      role: "parent",
      plan: "free",
      premium_until: null,
    };
  },

  onAuthChange(cb) {
    const { data } = getSupabase().auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  },

  async signInWithGoogle(next) {
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await getSupabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) throw new Error(error.message);
  },

  async signInWithPassword(email, password) {
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === "Invalid login credentials" ? "Email atau kata sandi salah." : error.message);
  },

  async signUp(email, password, name) {
    const { data, error } = await getSupabase().auth.signUp({
      email,
      password,
      options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/auth/callback?next=/dunia` },
    });
    if (error) throw new Error(error.message);
    return { needsConfirm: !data.session };
  },

  async signOut() {
    await getSupabase().auth.signOut();
  },

  async updateMyName(name) {
    const db = getSupabase();
    const { data } = await db.auth.getUser();
    if (!data.user) return;
    check(await db.from("profiles").update({ full_name: name }).eq("id", data.user.id));
  },

  async listCategories(includeInactive = false) {
    let q = getSupabase().from("playground_categories").select("*").order("sort_order");
    if (!includeInactive) q = q.eq("is_active", true);
    return (check(await q) as CategoryRow[]).sort(bySort);
  },

  async listThemes(includeScheduled = false) {
    let q = getSupabase().from("playground_themes").select("*").order("publish_at", { ascending: false });
    if (!includeScheduled) q = q.lte("publish_at", new Date().toISOString());
    return check(await q) as Theme[];
  },

  async listCards() {
    return check(await getSupabase().rpc("list_activity_cards")) as ActivityCard[];
  },

  async getActivity(id) {
    const res = await getSupabase()
      .from("playground_activities")
      .select("*")
      .eq("id", id)
      .lte("publish_at", new Date().toISOString())
      .maybeSingle();
    return (check(res) as Activity | null) ?? null;
  },

  async adminListActivities() {
    return check(
      await getSupabase().from("playground_activities").select("*").order("publish_at", { ascending: false }),
    ) as Activity[];
  },

  async saveActivity(a) {
    const { id, ...row } = a;
    const db = getSupabase().from("playground_activities");
    check(id ? await db.update(row).eq("id", id) : await db.insert(row));
  },

  async deleteActivity(id) {
    check(await getSupabase().from("playground_activities").delete().eq("id", id));
  },

  async saveCategory(c, originalSlug) {
    const db = getSupabase().from("playground_categories");
    check(originalSlug ? await db.update(c).eq("slug", originalSlug) : await db.insert(c));
  },

  async deleteCategory(slug) {
    check(await getSupabase().from("playground_categories").delete().eq("slug", slug));
  },

  async saveTheme(t, originalSlug) {
    const db = getSupabase().from("playground_themes");
    check(originalSlug ? await db.update(t).eq("slug", originalSlug) : await db.insert(t));
  },

  async deleteTheme(slug) {
    check(await getSupabase().from("playground_themes").delete().eq("slug", slug));
  },

  async uploadFile(file, folder) {
    const db = getSupabase();
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db.storage.from("content").upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error(error.message);
    return db.storage.from("content").getPublicUrl(path).data.publicUrl;
  },

  async listUsers() {
    return check(await getSupabase().from("profiles").select("*").order("created_at", { ascending: false })) as Profile[];
  },

  async updateUser(id, patch) {
    check(await getSupabase().from("profiles").update(patch).eq("id", id));
  },
};

/* ───────────────────────── Demo (localStorage) ───────────────────────── */

interface DemoDB {
  categories: CategoryRow[];
  themes: Theme[];
  activities: Activity[];
  users: Profile[];
  session: string | null;
}

const DEMO_KEY = "dmk.demo.v2";
const demoListeners = new Set<() => void>();

function demoLoad(): DemoDB {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw) as DemoDB;
  } catch {
    /* data rusak: mulai ulang */
  }
  const db: DemoDB = {
    categories: SAMPLE_CATEGORIES,
    themes: SAMPLE_THEMES,
    activities: SAMPLE_ACTIVITIES,
    users: [
      { id: "demo-admin", email: "admin@demo.local", full_name: "Admin Demo", avatar_url: null, role: "admin", plan: "premium", premium_until: null, created_at: "2026-11-01T00:00:00Z" },
      { id: "demo-parent", email: "orangtua@demo.local", full_name: "Bunda Demo", avatar_url: null, role: "parent", plan: "free", premium_until: null, created_at: "2026-11-02T00:00:00Z" },
    ],
    session: null,
  };
  demoSave(db);
  return db;
}

function demoSave(db: DemoDB) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(db));
}

function demoMutate(fn: (db: DemoDB) => void) {
  const db = demoLoad();
  fn(db);
  demoSave(db);
}

function demoMe(db: DemoDB): Profile | null {
  return db.users.find((u) => u.id === db.session) ?? null;
}

function demoRequireAdmin(db: DemoDB) {
  if (demoMe(db)?.role !== "admin") throw new Error("Hanya admin.");
}

function demoSignIn(email: string, name?: string) {
  demoMutate((db) => {
    let user = db.users.find((u) => u.email === email);
    if (!user) {
      user = { id: `demo-${Date.now()}`, email, full_name: name ?? email.split("@")[0], avatar_url: null, role: "parent", plan: "free", premium_until: null, created_at: new Date().toISOString() };
      db.users.push(user);
    }
    db.session = user.id;
  });
  demoListeners.forEach((l) => l());
}

const demoRepo: Repo = {
  mode: "demo",
  async getProfile() {
    return demoMe(demoLoad());
  },
  onAuthChange(cb) {
    demoListeners.add(cb);
    return () => demoListeners.delete(cb);
  },
  async signInWithGoogle() {
    demoSignIn("google@demo.local", "Pengguna Google (demo)");
  },
  async signInWithPassword(email) {
    demoSignIn(email.trim().toLowerCase());
  },
  async signUp(email, _password, name) {
    demoSignIn(email.trim().toLowerCase(), name);
    return { needsConfirm: false };
  },
  async signOut() {
    demoMutate((db) => (db.session = null));
    demoListeners.forEach((l) => l());
  },
  async updateMyName(name) {
    demoMutate((db) => {
      const me = demoMe(db);
      if (me) me.full_name = name;
    });
  },

  async listCategories(includeInactive = false) {
    return demoLoad().categories.filter((c) => includeInactive || c.is_active).sort(bySort);
  },
  async listThemes(includeScheduled = false) {
    const now = Date.now();
    return demoLoad().themes.filter((t) => includeScheduled || Date.parse(t.publish_at) <= now).sort(byPublishDesc);
  },
  async listCards() {
    const now = Date.now();
    return demoLoad()
      .activities.filter((a) => Date.parse(a.publish_at) <= now)
      .sort(byPublishDesc)
      .map(({ id, title, category, theme_slug, age_group, thumbnail_url, is_premium, publish_at }) => ({
        id, title, category, theme_slug, age_group, thumbnail_url, is_premium, publish_at,
      }));
  },
  async getActivity(id) {
    const db = demoLoad();
    const a = db.activities.find((x) => x.id === id);
    if (!a || Date.parse(a.publish_at) > Date.now()) return null;
    if (a.is_premium && !isPremiumProfile(demoMe(db))) return null;
    return a;
  },

  async adminListActivities() {
    const db = demoLoad();
    demoRequireAdmin(db);
    return [...db.activities].sort(byPublishDesc);
  },
  async saveActivity(a) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      if (a.id) db.activities = db.activities.map((x) => (x.id === a.id ? ({ ...x, ...a } as Activity) : x));
      else db.activities.push({ ...a, id: crypto.randomUUID() } as Activity);
    });
  },
  async deleteActivity(id) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      db.activities = db.activities.filter((x) => x.id !== id);
    });
  },
  async saveCategory(c, originalSlug) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      if (originalSlug) {
        db.categories = db.categories.map((x) => (x.slug === originalSlug ? c : x));
        db.activities.forEach((a) => a.category === originalSlug && (a.category = c.slug));
      } else {
        if (db.categories.some((x) => x.slug === c.slug)) throw new Error("Slug kategori sudah dipakai.");
        db.categories.push(c);
      }
    });
  },
  async deleteCategory(slug) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      if (db.activities.some((a) => a.category === slug)) throw new Error("Kategori masih memiliki konten.");
      db.categories = db.categories.filter((x) => x.slug !== slug);
    });
  },
  async saveTheme(t, originalSlug) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      if (originalSlug) {
        db.themes = db.themes.map((x) => (x.slug === originalSlug ? t : x));
        db.activities.forEach((a) => a.theme_slug === originalSlug && (a.theme_slug = t.slug));
      } else {
        if (db.themes.some((x) => x.slug === t.slug)) throw new Error("Slug tema sudah dipakai.");
        db.themes.push(t);
      }
    });
  },
  async deleteTheme(slug) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      db.themes = db.themes.filter((x) => x.slug !== slug);
      db.activities.forEach((a) => a.theme_slug === slug && (a.theme_slug = null));
    });
  },
  async uploadFile(file) {
    if (file.size > 1_500_000) throw new Error("Mode demo: file maksimal 1,5 MB.");
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error("Gagal membaca file."));
      r.readAsDataURL(file);
    });
  },
  async listUsers() {
    const db = demoLoad();
    demoRequireAdmin(db);
    return db.users;
  },
  async updateUser(id, patch) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      db.users = db.users.map((u) => (u.id === id ? { ...u, ...patch } : u));
    });
    demoListeners.forEach((l) => l());
  },
};

/** Masuk cepat untuk mode demo */
export function demoSignInAs(id: "demo-admin" | "demo-parent") {
  demoMutate((db) => (db.session = id));
  demoListeners.forEach((l) => l());
}

export const repo: Repo = supabaseConfigured ? supabaseRepo : demoRepo;
