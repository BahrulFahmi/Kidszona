"use client";

import { LEGAL } from "./legal";
import { optimizeUpload } from "./optimize";
import { TRIAL_DAYS } from "./plans";
import { SUPABASE_ANON_KEY, SUPABASE_URL, getSupabase, supabaseConfigured } from "./supabase/client";
import { EXTRA_ACTIVITIES, EXTRA_CATEGORIES, EXTRA_SUBCATEGORIES, SAMPLE_ACTIVITIES, SAMPLE_CATEGORIES, SAMPLE_SUBCATEGORIES, SAMPLE_THEMES } from "./sample-data";
import {
  isLockedCard,
  isPremiumProfile,
  type Activity,
  type ActivityCard,
  type CategoryRow,
  type Profile,
  type StarProgress,
  type Subcategory,
  type Theme,
  type FreePick,
  weekStart,
} from "./types";

export interface StorageObject {
  name: string;
  size: number;
  mimetype: string | null;
  created_at: string;
}

export type ActivityInput = Omit<Activity, "id" | "created_at"> & { id?: string };
export type UserPatch = Partial<Pick<Profile, "role" | "plan" | "premium_until" | "billing">>;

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
  /** Hapus akun sendiri beserta data di server (hak hapus data UU PDP) */
  deleteAccount(): Promise<void>;
  updateMyName(name: string): Promise<void>;

  listCategories(includeInactive?: boolean): Promise<CategoryRow[]>;
  listSubcategories(includeInactive?: boolean): Promise<Subcategory[]>;
  listThemes(includeScheduled?: boolean): Promise<Theme[]>;
  listCards(): Promise<ActivityCard[]>;
  getActivity(id: string): Promise<Activity | null>;

  adminListActivities(): Promise<Activity[]>;
  /** Konten gratis per pekan & kategori (dipilih admin) */
  listFreePicks(): Promise<FreePick[]>;
  setFreePick(week: string, category: string, activityId: string | null): Promise<void>;
  saveActivity(a: ActivityInput): Promise<void>;
  deleteActivity(id: string): Promise<void>;
  saveCategory(c: CategoryRow, originalSlug?: string): Promise<void>;
  deleteCategory(slug: string): Promise<void>;
  saveSubcategory(s: Omit<Subcategory, "id"> & { id?: string }): Promise<void>;
  deleteSubcategory(id: string): Promise<void>;
  saveTheme(t: Theme, originalSlug?: string): Promise<void>;
  deleteTheme(slug: string): Promise<void>;
  uploadFile(file: File, folder: string): Promise<string>;

  /** Admin: daftar file di bucket konten (untuk meteran & pembersihan) */
  adminStorageObjects(): Promise<StorageObject[]>;
  removeFiles(paths: string[]): Promise<void>;
  publicUrl(path: string): string;

  /** Gabungkan bintang per kegiatan ke akun (ambil yang terbesar); legacy = bintang lama perangkat */
  syncStars(earned: Record<string, number>, legacy?: number): Promise<StarProgress>;
  setStarGoal(target: number | null, reward: string): Promise<StarProgress>;
  resetStars(): Promise<StarProgress>;
  markStarted(key: string): Promise<StarProgress>;
  listUsers(): Promise<Profile[]>;
  updateUser(id: string, patch: UserPatch): Promise<void>;
}

const byPublishDesc = (a: { publish_at: string }, b: { publish_at: string }) =>
  Date.parse(b.publish_at) - Date.parse(a.publish_at);
const bySort = (a: { sort_order: number; name: string }, b: { sort_order: number; name: string }) =>
  a.sort_order - b.sort_order || a.name.localeCompare(b.name);

type DbError = { message: string; code?: string; details?: string | null } | null;

/** Ubah error database menjadi pesan yang dipahami admin */
function friendly(err: NonNullable<DbError>): string {
  switch (err.code) {
    case "23503":
      return "Data ini masih dipakai data lain. Pindahkan atau hapus konten terkait terlebih dahulu.";
    case "23505":
      return "Nama atau slug tersebut sudah dipakai. Gunakan nama lain.";
    case "23514":
      return "Isian tidak valid untuk kolom ini.";
    case "42501":
      return "Akses ditolak. Hanya admin yang dapat melakukan ini.";
    case "22P02":
      return "Format data tidak valid.";
    case "PGRST116":
      return "Data tidak ditemukan.";
  }
  if (/row-level security/i.test(err.message)) return "Akses ditolak. Hanya admin yang dapat melakukan ini.";
  if (/JWT|session/i.test(err.message)) return "Sesi berakhir. Silakan masuk lagi.";
  if (/Failed to fetch|NetworkError/i.test(err.message)) return "Tidak dapat terhubung ke server. Periksa koneksi internet.";
  return err.message;
}

function check<T>(res: { data: T; error: DbError }): T {
  if (res.error) throw new Error(friendly(res.error));
  return res.data;
}

/**
 * Ubah/hapus yang ditolak RLS tidak menghasilkan error, hanya 0 baris.
 * Minta baris kembali (.select()) lalu pastikan ada yang berubah.
 */
function changed(res: { data: unknown[] | null; error: DbError }, what = "Data") {
  const rows = check(res);
  if (!rows?.length) throw new Error(`${what} tidak ditemukan atau Anda tidak punya akses untuk mengubahnya.`);
}

/** Path file di bucket "content" dari URL publik Supabase */
export function storagePath(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const m = url.match(/\/storage\/v1\/object\/public\/content\/(.+)$/);
  return m ? decodeURIComponent(m[1].split("?")[0]) : null;
}

export function collectUrls(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => collectUrls(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => collectUrls(x, out));
  return out;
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
    // Cek dulu apakah provider Google sudah diaktifkan; jika belum, Supabase hanya menampilkan halaman error JSON
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } });
      if (res.ok) {
        const settings = (await res.json()) as { external?: Record<string, boolean> };
        if (settings.external && !settings.external.google) {
          throw new Error("Masuk dengan Google belum diaktifkan. Gunakan email dan kata sandi, atau hubungi admin.");
        }
      }
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("Masuk dengan Google")) throw e;
      /* gagal cek: lanjutkan saja */
    }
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
      // Catatan persetujuan orang tua (versi dokumen + waktu) tersimpan di metadata akun
      options: { data: { full_name: name, consent_version: LEGAL.version, consent_at: new Date().toISOString() }, emailRedirectTo: `${window.location.origin}/auth/callback?next=/dunia` },
    });
    if (error) throw new Error(error.message);
    return { needsConfirm: !data.session };
  },

  async signOut() {
    await getSupabase().auth.signOut();
  },

  async deleteAccount() {
    const db = getSupabase();
    const { error } = await db.rpc("delete_my_account");
    if (error) throw new Error(error.code === "P0001" ? error.message : friendly(error));
    // Sesi sudah tidak berlaku; bersihkan token di perangkat
    await db.auth.signOut({ scope: "local" }).catch(() => undefined);
  },

  async updateMyName(name) {
    const db = getSupabase();
    const { data } = await db.auth.getUser();
    if (!data.user) return;
    changed(await db.from("profiles").update({ full_name: name }).eq("id", data.user.id).select("id"), "Profil");
  },

  async listCategories(includeInactive = false) {
    let q = getSupabase().from("playground_categories").select("*").order("sort_order");
    if (!includeInactive) q = q.eq("is_active", true);
    return (check(await q) as CategoryRow[]).sort(bySort);
  },

  async listSubcategories(includeInactive = false) {
    let q = getSupabase().from("playground_subcategories").select("id, category, name, emoji, sort_order, is_active");
    if (!includeInactive) q = q.eq("is_active", true);
    return (check(await q) as Subcategory[]).sort(bySort);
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

  async listFreePicks() {
    return check(await getSupabase().from("free_picks").select("week_start, category, activity_id").order("week_start", { ascending: false })) as FreePick[];
  },

  async setFreePick(week, category, activityId) {
    const db = getSupabase().from("free_picks");
    if (activityId) check(await db.upsert({ week_start: week, category, activity_id: activityId }));
    else check(await db.delete().eq("week_start", week).eq("category", category));
  },

  async adminListActivities() {
    return check(
      await getSupabase().from("playground_activities").select("*").order("publish_at", { ascending: false }),
    ) as Activity[];
  },

  async saveActivity(a) {
    const { id, ...row } = a;
    const db = getSupabase().from("playground_activities");
    if (id) changed(await db.update(row).eq("id", id).select("id"), "Konten");
    else check(await db.insert(row));
  },

  async deleteActivity(id) {
    const db = getSupabase();
    const res = await db.from("playground_activities").delete().eq("id", id).select("thumbnail_url, printable_pdf_url, config");
    changed(res, "Konten");
    // Bersihkan file milik konten ini dari storage (gagal di sini tidak membatalkan penghapusan)
    const row = res.data![0];
    const paths = Array.from(new Set(collectUrls(row).map(storagePath).filter((p): p is string => !!p)));
    if (paths.length) {
      // Jangan hapus file yang masih dipakai konten lain
      const { data: others } = await db.from("playground_activities").select("thumbnail_url, printable_pdf_url, config");
      const used = new Set(collectUrls(others ?? []).map(storagePath));
      const orphan = paths.filter((p) => !used.has(p));
      if (orphan.length) await db.storage.from("content").remove(orphan);
    }
  },

  async saveCategory(c, originalSlug) {
    const db = getSupabase().from("playground_categories");
    const row = { slug: c.slug, name: c.name, icon: c.icon, engine: c.engine, color: c.color, sort_order: c.sort_order, is_active: c.is_active, image_url: c.image_url || null };
    if (originalSlug) changed(await db.update(row).eq("slug", originalSlug).select("slug"), "Kategori");
    else check(await db.insert(row));
  },

  async deleteCategory(slug) {
    const db = getSupabase();
    const { count } = await db.from("playground_activities").select("id", { count: "exact", head: true }).eq("category", slug);
    if (count) throw new Error(`Kategori masih berisi ${count} konten. Pindahkan atau hapus kontennya terlebih dahulu.`);
    changed(await db.from("playground_categories").delete().eq("slug", slug).select("slug"), "Kategori");
  },

  async saveSubcategory(s) {
    const { id, ...row } = s;
    const db = getSupabase().from("playground_subcategories");
    if (id) changed(await db.update(row).eq("id", id).select("id"), "Sub kategori");
    else check(await db.insert(row));
  },

  async deleteSubcategory(id) {
    changed(await getSupabase().from("playground_subcategories").delete().eq("id", id).select("id"), "Sub kategori");
  },

  async saveTheme(t, originalSlug) {
    const db = getSupabase().from("playground_themes");
    const row = { slug: t.slug, title: t.title, tagline: t.tagline, emoji: t.emoji, color: t.color, publish_at: t.publish_at, image_url: t.image_url || null };
    if (originalSlug) changed(await db.update(row).eq("slug", originalSlug).select("slug"), "Tema");
    else check(await db.insert(row));
  },

  async deleteTheme(slug) {
    changed(await getSupabase().from("playground_themes").delete().eq("slug", slug).select("slug"), "Tema");
  },

  async uploadFile(original, folder) {
    const db = getSupabase();
    const file = await optimizeUpload(original, folder);
    if (file.size > 15 * 1024 * 1024) throw new Error("File terlalu besar (maksimal 15 MB). Perkecil atau pecah file-nya dulu.");
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db.storage.from("content").upload(path, file, {
      contentType: file.type || undefined,
      upsert: false,
      // Nama file unik (UUID) dan tidak pernah ditimpa: aman disimpan browser selama 1 tahun
      cacheControl: "31536000",
    });
    if (error) {
      if (/row-level security|Unauthorized|403/i.test(error.message)) throw new Error("Unggah ditolak. Hanya admin yang dapat mengunggah file.");
      if (/exceeded|too large|413/i.test(error.message)) throw new Error("File terlalu besar untuk diunggah.");
      throw new Error(error.message);
    }
    return db.storage.from("content").getPublicUrl(path).data.publicUrl;
  },

  async adminStorageObjects() {
    return (check(await getSupabase().rpc("admin_storage_objects")) as StorageObject[]).map((o) => ({ ...o, size: Number(o.size) }));
  },

  async removeFiles(paths) {
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await getSupabase().storage.from("content").remove(paths.slice(i, i + 100));
      if (error) throw new Error(error.message);
    }
  },

  publicUrl(path) {
    return getSupabase().storage.from("content").getPublicUrl(path).data.publicUrl;
  },

  async syncStars(earned, legacy = 0) {
    return toStars(check(await getSupabase().rpc("sync_stars", { p_earned: earned, p_legacy: Math.round(legacy) })));
  },

  async setStarGoal(target, reward) {
    return toStars(check(await getSupabase().rpc("set_star_goal", { p_target: target, p_reward: reward })));
  },

  async resetStars() {
    return toStars(check(await getSupabase().rpc("reset_stars")));
  },

  async markStarted(key) {
    return toStars(check(await getSupabase().rpc("mark_started", { p_key: key })));
  },

  async listUsers() {
    return check(await getSupabase().from("profiles").select("*").order("created_at", { ascending: false })) as Profile[];
  },

  async updateUser(id, patch) {
    changed(await getSupabase().from("profiles").update(patch).eq("id", id).select("id"), "Pengguna");
  },
};

/* ───────────────────────── Demo (localStorage) ───────────────────────── */

interface DemoDB {
  categories: CategoryRow[];
  subcategories?: Subcategory[];
  themes: Theme[];
  activities: Activity[];
  users: Profile[];
  session: string | null;
  /** Senin (YYYY-MM-DD) → kategori → id konten gratis pekan itu */
  freePicks?: Record<string, Record<string, string>>;
}

const DEMO_KEY = "dmk.demo.v2";
/** Contoh konten gratis pekan ini di mode demo (1 per kategori) */
const DEMO_FREE: Record<string, string> = { mewarnai: "space-color", menulis: "write-abc", cerita: "story-kelinci", mengenal: "kenal-buah" };
const demoFreeNow = (db: DemoDB) => new Set(Object.values(db.freePicks?.[weekStart()] ?? {}));
const demoListeners = new Set<() => void>();

function demoLoad(): DemoDB {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) {
      const db = JSON.parse(raw) as DemoDB;
      // Data demo lama: tambahkan kategori Cerita & Mengenal sekali saja
      if (!db.categories.some((c) => c.slug === "cerita")) {
        db.categories.push(...EXTRA_CATEGORIES);
        db.subcategories = [...(db.subcategories ?? SAMPLE_SUBCATEGORIES), ...EXTRA_SUBCATEGORIES];
        db.activities.push(...EXTRA_ACTIVITIES);
        demoSave(db);
      }
      if (!db.freePicks || Object.values(db.freePicks).some((v) => typeof v === "string")) {
        db.freePicks = { [weekStart()]: DEMO_FREE };
        const blank = db.activities.find((a) => a.id === "draw-blank");
        if (blank) blank.always_free = true;
        demoSave(db);
      }
      return db;
    }
  } catch {
    /* data rusak: mulai ulang */
  }
  const db: DemoDB = {
    categories: [...SAMPLE_CATEGORIES, ...EXTRA_CATEGORIES],
    subcategories: [...SAMPLE_SUBCATEGORIES, ...EXTRA_SUBCATEGORIES],
    themes: SAMPLE_THEMES,
    activities: [...SAMPLE_ACTIVITIES, ...EXTRA_ACTIVITIES],
    users: [
      { id: "demo-admin", email: "admin@demo.local", full_name: "Admin Demo", avatar_url: null, role: "admin", plan: "premium", premium_until: null, created_at: "2026-11-01T00:00:00Z" },
      { id: "demo-parent", email: "orangtua@demo.local", full_name: "Bunda Demo", avatar_url: null, role: "parent", plan: "free", premium_until: null, created_at: "2026-11-02T00:00:00Z" },
    ],
    session: null,
    freePicks: { [weekStart()]: DEMO_FREE },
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

/** Slug tema terbit paling baru (sama dengan current_theme_slug() di database) */
function demoCurrentTheme(db: DemoDB): string | null {
  const now = Date.now();
  return [...db.themes].filter((t) => Date.parse(t.publish_at) <= now).sort(byPublishDesc)[0]?.slug ?? null;
}

function demoRequireAdmin(db: DemoDB) {
  if (demoMe(db)?.role !== "admin") throw new Error("Hanya admin.");
}

function demoSignIn(email: string, name?: string) {
  demoMutate((db) => {
    let user = db.users.find((u) => u.email === email);
    if (!user) {
      // Akun baru: uji coba Premium (sama dengan handle_new_user di database)
      user = { id: `demo-${Date.now()}`, email, full_name: name ?? email.split("@")[0], avatar_url: null, role: "parent", plan: "premium", premium_until: new Date(Date.now() + TRIAL_DAYS * 864e5).toISOString(), created_at: new Date().toISOString() };
      db.users.push(user);
    }
    db.session = user.id;
  });
  demoListeners.forEach((l) => l());
}

const demoRepo: Repo = {
  // Mode demo menyimpan file sebagai data URL di localStorage, bukan di storage
  adminStorageObjects: async () => [],
  removeFiles: async () => undefined,
  publicUrl: (path) => path,
  syncStars: (earned, legacy) => demoStarsRepo.syncStars(earned, legacy),
  setStarGoal: (target, reward) => demoStarsRepo.setStarGoal(target, reward),
  resetStars: () => demoStarsRepo.resetStars(),
  markStarted: (key) => demoStarsRepo.markStarted(key),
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
  async deleteAccount() {
    demoMutate((db) => {
      const me = demoMe(db);
      if (!me) throw new Error("Harus masuk terlebih dahulu.");
      if (me.role === "admin" && db.users.filter((u) => u.role === "admin").length <= 1)
        throw new Error("Admin terakhir tidak dapat menghapus akunnya. Tetapkan admin lain terlebih dahulu.");
      db.users = db.users.filter((u) => u.id !== me.id);
      db.session = null;
    });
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
  async listSubcategories(includeInactive = false) {
    return (demoLoad().subcategories ?? SAMPLE_SUBCATEGORIES).filter((s) => includeInactive || s.is_active).sort(bySort);
  },
  async listThemes(includeScheduled = false) {
    const now = Date.now();
    return demoLoad().themes.filter((t) => includeScheduled || Date.parse(t.publish_at) <= now).sort(byPublishDesc);
  },
  async listCards() {
    const now = Date.now();
    const db = demoLoad();
    const cur = demoCurrentTheme(db);
    const free = demoFreeNow(db);
    return db.activities
      .filter((a) => Date.parse(a.publish_at) <= now)
      .sort(byPublishDesc)
      .map(({ id, title, category, subcategory_id, theme_slug, age_group, thumbnail_url, is_premium, publish_at, config, always_free }) => ({
        id, title, category, subcategory_id: subcategory_id ?? null, theme_slug, age_group, thumbnail_url, is_premium, publish_at,
        archived: !!theme_slug && theme_slug !== cur,
        reference_url: (config as { reference_url?: string }).reference_url || null,
        always_free: !!always_free,
        free_week: free.has(id),
      }));
  },
  async getActivity(id) {
    const db = demoLoad();
    const a = db.activities.find((x) => x.id === id);
    if (!a || Date.parse(a.publish_at) > Date.now()) return null;
    const free_week = demoFreeNow(db).has(a.id);
    if (isLockedCard({ always_free: a.always_free, free_week }, isPremiumProfile(demoMe(db)))) return null;
    return a;
  },

  async listFreePicks() {
    const db = demoLoad();
    return Object.entries(db.freePicks ?? {})
      .flatMap(([week_start, cats]) => Object.entries(cats).map(([category, activity_id]) => ({ week_start, category, activity_id })))
      .sort((a, b) => b.week_start.localeCompare(a.week_start));
  },
  async setFreePick(week, category, activityId) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      const picks = { ...(db.freePicks ?? {}) };
      const wk = { ...(picks[week] ?? {}) };
      if (activityId) wk[category] = activityId;
      else delete wk[category];
      picks[week] = wk;
      db.freePicks = picks;
    });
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
        (db.subcategories ?? []).forEach((x) => x.category === originalSlug && (x.category = c.slug));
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
      db.subcategories = (db.subcategories ?? []).filter((x) => x.category !== slug);
    });
  },
  async saveSubcategory(s) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      const list = db.subcategories ?? [...SAMPLE_SUBCATEGORIES];
      if (list.some((x) => x.category === s.category && x.name.toLowerCase() === s.name.toLowerCase() && x.id !== s.id)) {
        throw new Error("Sub kategori dengan nama itu sudah ada.");
      }
      db.subcategories = s.id ? list.map((x) => (x.id === s.id ? ({ ...x, ...s } as Subcategory) : x)) : [...list, { ...s, id: crypto.randomUUID() }];
    });
  },
  async deleteSubcategory(id) {
    demoMutate((db) => {
      demoRequireAdmin(db);
      db.subcategories = (db.subcategories ?? SAMPLE_SUBCATEGORIES).filter((x) => x.id !== id);
      db.activities.forEach((a) => a.subcategory_id === id && (a.subcategory_id = null));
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
  async uploadFile(original, folder) {
    const file = await optimizeUpload(original, folder);
    // Mode demo menyimpan file di localStorage (kuota ±5 MB per situs)
    if (file.size > 2_000_000) throw new Error("Mode demo: file maksimal 2 MB. Hubungkan Supabase untuk file lebih besar.");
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

/* ───────────────────────── Bintang ───────────────────────── */

function toStars(row: unknown): StarProgress {
  const r = (row ?? {}) as Partial<StarProgress>;
  return {
    earned: r.earned && typeof r.earned === "object" ? r.earned : {},
    started: r.started && typeof r.started === "object" ? r.started : {},
    stars: r.stars ?? 0,
    completed: r.completed ?? 0,
    goal_target: r.goal_target ?? null,
    goal_reward: r.goal_reward ?? null,
    goal_base: r.goal_base ?? 0,
  };
}

/** Versi demo dari fungsi sync_stars di database (disimpan per akun demo) */
type DemoStars = StarProgress & { bonus: number };
const demoStarsKey = () => `dmk.demo.stars.${demoLoad().session ?? "anon"}`;
function demoStarsLoad(): DemoStars | null {
  try {
    const raw = localStorage.getItem(demoStarsKey());
    return raw ? (JSON.parse(raw) as DemoStars) : null;
  } catch {
    return null;
  }
}
function demoStarsSave(s: DemoStars): StarProgress {
  const total = Object.values(s.earned).reduce((a, b) => a + b, 0);
  const next = { ...s, stars: s.bonus + total, completed: Object.keys(s.earned).length };
  localStorage.setItem(demoStarsKey(), JSON.stringify(next));
  return toStars(next);
}
function demoStarsMerge(earned: Record<string, number>, legacy: number): DemoStars {
  const cur = demoStarsLoad() ?? { ...toStars(null), bonus: Math.min(300, Math.max(0, Math.round(legacy))) };
  const merged = { ...cur.earned };
  for (const [k, v] of Object.entries(earned)) {
    if (typeof v !== "number" || !k) continue;
    merged[k] = Math.max(merged[k] ?? 0, Math.min(3, Math.max(1, Math.round(v))));
  }
  return { ...cur, earned: merged };
}
const demoStarsRepo: Pick<Repo, "syncStars" | "setStarGoal" | "resetStars" | "markStarted"> = {
  async markStarted(key) {
    const cur = demoStarsMerge({}, 0);
    if (cur.started[key] || cur.earned[key]) return demoStarsSave(cur);
    return demoStarsSave({ ...cur, started: { ...cur.started, [key]: Date.now() } });
  },
  async syncStars(earned, legacy = 0) {
    return demoStarsSave(demoStarsMerge(earned, legacy));
  },
  async setStarGoal(target, reward) {
    if (target !== null && (target < 1 || target > 1000)) throw new Error("Target bintang harus 1–1000.");
    const cur = demoStarsMerge({}, 0);
    const stars = cur.bonus + Object.values(cur.earned).reduce((a, b) => a + b, 0);
    return demoStarsSave({ ...cur, goal_target: target, goal_reward: target === null ? null : reward.trim().slice(0, 80) || null, goal_base: stars });
  },
  async resetStars() {
    const cur = demoStarsMerge({}, 0);
    return demoStarsSave({ ...cur, earned: {}, started: {}, bonus: 0, goal_base: 0 });
  },
};

/** Masuk cepat untuk mode demo */
export function demoSignInAs(id: "demo-admin" | "demo-parent") {
  demoMutate((db) => (db.session = id));
  demoListeners.forEach((l) => l());
}

export const repo: Repo = supabaseConfigured ? supabaseRepo : demoRepo;
