import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import FilmCard from "@/components/FilmCard";
import type { Film } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MyFilmsPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/my-films");

  // RLS: хэрэглэгч зөвхөн өөрийн худалдан авалтыг харна
  const supabase = await createClient();
  const { data } = await supabase
    .from("purchases")
    .select("id, films(id, slug, title, description, poster_url, stream_uid, trailer_stream_uid, duration_min, price_mnt)")
    .eq("status", "paid")
    .order("paid_at", { ascending: false });

  const seen = new Set<string>();
  const films: Film[] = [];
  for (const row of (data ?? []) as unknown as { films: Film | Film[] | null }[]) {
    const f = Array.isArray(row.films) ? row.films[0] : row.films;
    if (f && !seen.has(f.id)) {
      seen.add(f.id);
      films.push(f);
    }
  }

  return (
    <>
      <h2 className="section-title">Миний кинонууд</h2>
      {films.length === 0 ? (
        <p className="empty">Та одоогоор кино худалдаж аваагүй байна.</p>
      ) : (
        <div className="grid">
          {films.map((f) => (
            <FilmCard key={f.id} film={f} owned />
          ))}
        </div>
      )}
    </>
  );
}
