"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Proyek Supabase Kidszona. Kunci "publishable" memang dirancang untuk browser
 * (akses data dijaga RLS), jadi aman dijadikan bawaan agar deploy (mis. Vercel)
 * langsung tersambung tanpa mengatur environment variable.
 * Set NEXT_PUBLIC_DEMO=1 untuk memaksa mode demo (data di browser saja).
 */
const DEFAULT_URL = "https://vitwttcpijszibzoavdz.supabase.co";
const DEFAULT_KEY = "sb_publishable_fdfXK8i28mACnSG2VsTCRw_gb5GAYAw";
const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";

export const SUPABASE_URL = DEMO ? "" : process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL;
export const SUPABASE_ANON_KEY = DEMO ? "" : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_KEY;
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return client;
}
