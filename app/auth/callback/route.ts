import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// И-мэйлээр ирсэн нэвтрэх холбоосыг дарахад энд ирнэ.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/";
  // Зөвхөн өөрийн сайтын замыг зөвшөөрнө (open redirect-ээс сэргийлнэ)
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=1`);
}
