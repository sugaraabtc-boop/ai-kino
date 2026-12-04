export function formatMnt(amount: number) {
  if (amount === 0) return "Үнэгүй";
  return `${amount.toLocaleString("en-US")}₮`;
}

export type Film = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  poster_url: string | null;
  stream_uid: string;
  trailer_stream_uid: string | null;
  duration_min: number | null;
  price_mnt: number;
};
