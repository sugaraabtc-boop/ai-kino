import Link from "next/link";
import { formatMnt, type Film } from "@/lib/format";
import { thumbnailUrl } from "@/lib/stream";

export function posterFor(film: Pick<Film, "poster_url" | "trailer_stream_uid">) {
  if (film.poster_url) return film.poster_url;
  if (film.trailer_stream_uid) return thumbnailUrl(film.trailer_stream_uid);
  return undefined;
}

export default function FilmCard({ film, owned }: { film: Film; owned?: boolean }) {
  const poster = posterFor(film);
  return (
    <Link href={`/films/${film.slug}`} className="card">
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="poster" src={poster} alt={film.title} loading="lazy" />
      ) : (
        <div className="poster" />
      )}
      <div className="title">{film.title}</div>
      <div className="meta">
        {owned ? "Худалдаж авсан" : formatMnt(film.price_mnt)}
        {film.duration_min ? ` · ${film.duration_min} мин` : ""}
      </div>
    </Link>
  );
}
