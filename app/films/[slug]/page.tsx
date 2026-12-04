import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient, getUser } from "@/lib/supabase/server";
import { hasPaidAccess } from "@/lib/payments";
import { createPlaybackToken, iframeUrl } from "@/lib/stream";
import { formatMnt, type Film } from "@/lib/format";
import { posterFor } from "@/components/FilmCard";
import BuyButton from "@/components/BuyButton";

export const dynamic = "force-dynamic";

async function getFilm(slug: string): Promise<Film | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("films")
    .select("id, slug, title, description, poster_url, stream_uid, trailer_stream_uid, duration_min, price_mnt")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  return (data as Film | null) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const film = await getFilm((await params).slug);
  return film ? { title: `${film.title} — AI KINO`, description: film.description ?? undefined } : {};
}

export default async function FilmPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const film = await getFilm(slug);
  if (!film) notFound();

  const user = await getUser();
  const canWatch = film.price_mnt === 0 || (user ? await hasPaidAccess(user.id, film.id) : false);
  const poster = posterFor(film);

  // Эрхтэй бол бүтэн кино (signed token), эрхгүй бол трейлер (нээлттэй UID)
  let playerSrc: string | null = null;
  if (canWatch) {
    const token = await createPlaybackToken(film.stream_uid);
    playerSrc = iframeUrl(token, { poster });
  } else if (film.trailer_stream_uid) {
    playerSrc = iframeUrl(film.trailer_stream_uid, { poster });
  }

  return (
    <>
      {playerSrc ? (
        <div className="player">
          <iframe
            src={playerSrc}
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
            allowFullScreen
            title={film.title}
          />
        </div>
      ) : (
        <div className="player" />
      )}

      <div className="film-info">
        <div>
          <h1>{film.title}</h1>
          <p>
            {canWatch ? (
              <span className="badge ok">Үзэх эрхтэй</span>
            ) : (
              <span className="badge">{film.trailer_stream_uid ? "Трейлер үзэж байна" : "Төлбөртэй"}</span>
            )}
            {film.duration_min ? <span className="notice"> · {film.duration_min} минут</span> : null}
          </p>
          {film.description && <p className="desc">{film.description}</p>}
        </div>

        {!canWatch && (
          <BuyButton filmId={film.id} priceLabel={formatMnt(film.price_mnt)} loggedIn={!!user} slug={film.slug} />
        )}
      </div>
    </>
  );
}
