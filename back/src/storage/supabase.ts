import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

export const supabase = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  : null;

export function requireSupabase() {
  if (!supabase) throw new Error("Supabase storage is not configured");
  return supabase;
}
