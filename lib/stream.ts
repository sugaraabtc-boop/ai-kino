// Cloudflare Stream: signed token үүсгэх, тоглуулагчийн URL.
// Signed token-ийг өөрийн сервер дээр signing key-ээр гаргадаг тул хүсэлт бүрт Cloudflare API дуудахгүй.
import { importJWK, SignJWT } from "jose";

const CUSTOMER_CODE = process.env.NEXT_PUBLIC_CF_STREAM_CUSTOMER_CODE;
const KEY_ID = process.env.CF_STREAM_SIGNING_KEY_ID;
const JWK_B64 = process.env.CF_STREAM_SIGNING_JWK;

let keyPromise: ReturnType<typeof importJWK> | null = null;

function getSigningKey() {
  if (!KEY_ID || !JWK_B64) {
    throw new Error("CF_STREAM_SIGNING_KEY_ID / CF_STREAM_SIGNING_JWK тохируулаагүй байна");
  }
  // Cloudflare-ийн буцаадаг jwk нь base64-өөр кодлогдсон JSON
  keyPromise ??= importJWK(JSON.parse(Buffer.from(JWK_B64, "base64").toString("utf8")), "RS256");
  return keyPromise;
}

/**
 * Бүтэн киног тоглуулах богино хугацаатай token.
 * Видео дээр requireSignedURLs = true байх ёстой (npm run stream -- protect <uid>).
 */
export async function createPlaybackToken(videoUid: string, ttlSeconds = 4 * 60 * 60) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ sub: videoUid, kid: KEY_ID })
    .setProtectedHeader({ alg: "RS256", kid: KEY_ID })
    .setNotBefore(now - 60)
    .setExpirationTime(now + ttlSeconds)
    .sign(await getSigningKey());
}

function base() {
  if (!CUSTOMER_CODE) throw new Error("NEXT_PUBLIC_CF_STREAM_CUSTOMER_CODE тохируулаагүй байна");
  return `https://customer-${CUSTOMER_CODE}.cloudflarestream.com`;
}

/** UID (нээлттэй видео) эсвэл signed token-оор iframe тоглуулагчийн URL. */
export function iframeUrl(uidOrToken: string, opts: { poster?: string; autoplay?: boolean } = {}) {
  const params = new URLSearchParams();
  if (opts.poster) params.set("poster", opts.poster);
  if (opts.autoplay) params.set("autoplay", "true");
  const qs = params.toString();
  return `${base()}/${uidOrToken}/iframe${qs ? `?${qs}` : ""}`;
}

/** Нээлттэй видеоны (трейлер) зураг. */
export function thumbnailUrl(uid: string, time = "5s") {
  return `${base()}/${uid}/thumbnails/thumbnail.jpg?time=${time}&height=600`;
}
