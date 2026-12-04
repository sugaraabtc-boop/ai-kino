// Cloudflare Stream-ийн туслах скрипт.
//   npm run stream -- list              → видеонууд, UID, customer code
//   npm run stream -- create-key        → signed token-ийн signing key үүсгэх
//   npm run stream -- protect <UID>     → видеог signed URL шаарддаг болгох (бүтэн кинонд)
//   npm run stream -- unprotect <UID>   → нээлттэй болгох (трейлерт)
//
// Шаардлага: .env.local дотор CF_ACCOUNT_ID, CF_API_TOKEN (эрх: Account → Stream → Edit)

const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;
if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
  console.error("CF_ACCOUNT_ID болон CF_API_TOKEN-ийг .env.local-д тохируулна уу.");
  process.exit(1);
}

const API = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/stream`;

async function cf(path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${CF_API_TOKEN}`, "Content-Type": "application/json", ...init.headers },
  });
  const json = await res.json();
  if (!json.success) {
    console.error("Cloudflare алдаа:", JSON.stringify(json.errors, null, 2));
    process.exit(1);
  }
  return json.result;
}

const [cmd, arg] = process.argv.slice(2);

switch (cmd) {
  case "list": {
    const videos = await cf("");
    if (!videos.length) console.log("Видео алга. Dashboard → Images & Stream → Hosted videos дээр upload хийнэ үү.");
    for (const v of videos) {
      console.log(
        [
          v.uid,
          v.readyToStream ? "бэлэн" : `боловсруулж байна (${v.status?.state ?? "?"})`,
          v.requireSignedURLs ? "🔒 signed" : "🌐 нээлттэй",
          `${Math.round(v.duration ?? 0)}с`,
          v.meta?.name ?? "",
        ].join("  |  "),
      );
    }
    const hls = videos[0]?.playback?.hls;
    const code = hls?.match(/customer-([a-z0-9]+)\.cloudflarestream\.com/)?.[1];
    if (code) console.log(`\nNEXT_PUBLIC_CF_STREAM_CUSTOMER_CODE=${code}`);
    break;
  }

  case "create-key": {
    const key = await cf("/keys", { method: "POST" });
    console.log("Доорх 2 мөрийг .env.local-д хуулна уу (энэ түлхүүрийг дахин харуулахгүй):\n");
    console.log(`CF_STREAM_SIGNING_KEY_ID=${key.id}`);
    console.log(`CF_STREAM_SIGNING_JWK=${key.jwk}`);
    break;
  }

  case "protect":
  case "unprotect": {
    if (!arg) {
      console.error(`Хэрэглээ: npm run stream -- ${cmd} <UID>`);
      process.exit(1);
    }
    const v = await cf(`/${arg}`, {
      method: "POST",
      body: JSON.stringify({ uid: arg, requireSignedURLs: cmd === "protect" }),
    });
    console.log(`${v.uid}: requireSignedURLs = ${v.requireSignedURLs}`);
    break;
  }

  default:
    console.log("Командууд: list | create-key | protect <UID> | unprotect <UID>");
}
