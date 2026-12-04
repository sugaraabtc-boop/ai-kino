// АНХААР: Энэ файлыг зөвхөн сервер талын кодоос (route handler, server component) import хийнэ.
// Service role key нь RLS-ийг алгасдаг тул browser руу хэзээ ч гарах ёсгүй.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let admin: SupabaseClient | null = null;

export function createAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient() зөвхөн сервер дээр ажиллана");
  }
  admin ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  return admin;
}