import { createClient } from "@/lib/supabase/server";
import FilmCard from "@/components/FilmCard";
import type { Film } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("films")
    .select("id, slug, title, description, poster_url, stream_uid, trailer_stream_uid, duration_min, price_mnt")
    .eq("published", true)
    .order("created_at", { ascending: false });

  const films = (data ?? []) as Film[];

  return (
    <>
      <h2 className="section-title">Шинэ AI кинонууд</h2>
      {error && <p className="error">Кино ачаалж чадсангүй: {error.message}</p>}
      {films.length === 0 ? (
        <p className="empty">
          Одоогоор кино байхгүй байна. Supabase-ийн <code>films</code> хүснэгтэд кино нэмээд <code>published = true</code> болгоно уу.
        </p>
      ) : (
        <div className="grid">
          {films.map((f) => (
            <FilmCard key={f.id} film={f} />
          ))}
        </div>
      )}
    </>
  );
}
