# AI KINO — туршилтын хувилбар

AI-аар бүтээсэн киног төлбөртэйгээр үзүүлэх сайт.

**Стек:** Next.js 15 · Supabase (DB + нэвтрэлт) · Cloudflare Stream (видео) · QPay (төлбөр)

## Яаж ажилладаг вэ

```
Хэрэглэгч → киноны хуудас
   ├─ эрхгүй  → трейлер (нээлттэй) + "Худалдаж авах"
   │            → /api/checkout → pending purchase (+ QPay нэхэмжлэх)
   │            → төлбөр орно → status = paid
   └─ эрхтэй  → сервер 4 цагийн signed token гаргана → бүтэн кино
```

Видео Cloudflare-аас шууд хэрэглэгч рүү урсдаг. Таны сервер болон Vercel-ээр дамжихгүй.

---

## 1. Суулгах

```bash
npm install
cp .env.example .env.local
```

Node.js 20.6 буюу түүнээс шинэ хувилбар хэрэгтэй.

## 2. Supabase

1. https://supabase.com дээр шинэ project үүсгэнэ.
2. **SQL Editor** дээр `supabase/schema.sql`-ийг бүтнээр нь ажиллуулна.
3. **Project Settings → API** хэсгээс `URL`, `anon` key, `service_role` key-г `.env.local`-д хуулна.
4. **Authentication → URL Configuration** хэсэгт:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback`

## 3. Cloudflare Stream

1. **Images & Stream → Plans** хэсгээс Stream-ийг идэвхжүүлнэ ($5/сар, 1,000 минут).
2. **Images & Stream → Hosted videos** хэсэгт бүтэн кино болон трейлерээ upload хийнэ.
3. **My Profile → API Tokens → Create Token** хийнэ. Эрх нь: *Account → Stream → Edit*.
   `.env.local`-д `CF_ACCOUNT_ID`, `CF_API_TOKEN`-ийг бичнэ. Account ID нь dashboard-ын URL дахь урт код.
4. Терминал дээр:

```bash
npm run stream -- list            # UID-ууд болон customer code харагдана
npm run stream -- create-key      # гарсан 2 мөрийг .env.local-д хуулна
npm run stream -- protect <БҮТЭН_КИНОНЫ_UID>   # бүтэн киног хамгаална
```

`list` командын гаралтад харагдах `NEXT_PUBLIC_CF_STREAM_CUSTOMER_CODE=...` мөрийг мөн `.env.local`-д хуулна.

> Трейлерийг **protect хийхгүй**. Энэ нь нээлттэй байх ёстой.

## 4. Кино нэмэх

Supabase-ийн **Table Editor → films** хэсэгт шинэ мөр нэмнэ, эсвэл `schema.sql`-ийн төгсгөлд байгаа жишээ `insert`-ийг ашиглана:

| Талбар | Жишээ |
|---|---|
| slug | `anhny-kino` (URL дээр харагдана) |
| title | Анхны AI кино |
| stream_uid | бүтэн киноны UID |
| trailer_stream_uid | трейлерийн UID |
| price_mnt | 3000 (0 бол үнэгүй) |
| published | true |

## 5. Ажиллуулах

```bash
npm run dev
```

http://localhost:3000 хаягаар орж дараахыг шалгана:

1. Нүүр хуудсанд кино харагдаж байна уу?
2. Киноны хуудсанд трейлер тоглогдож байна уу?
3. **Нэвтрэх** → и-мэйлээр ирсэн холбоосыг дарахад нэвтэрч байна уу?
4. **Худалдаж авах** → **Тест төлбөр төлөх** дарахад бүтэн кино тоглогдож байна уу?
5. Өөр хөтөч эсвэл incognito цонхоор бүтэн киноны UID-аар шууд тоглуулахыг оролдоход **тоглогдохгүй** байх ёстой.

## 6. QPay холбох

QPay-тэй merchant гэрээ хийсний дараа:

```env
PAYMENT_PROVIDER=qpay
QPAY_BASE_URL=...      # QPay-ээс өгсөн (sandbox эсвэл production)
QPAY_USERNAME=...
QPAY_PASSWORD=...
QPAY_INVOICE_CODE=...
NEXT_PUBLIC_SITE_URL=https://таны-домэйн   # callback ажиллахад нийтэд нээлттэй URL хэрэгтэй
```

`lib/qpay.ts` дахь endpoint болон талбаруудыг QPay-ээс өгсөн баримт бичигтэй тулгаж шалгаарай.

## 7. Интернэтэд байршуулах (Vercel)

1. Кодыг GitHub руу push хийнэ.
2. https://vercel.com → **Add New Project** → repo-гоо сонгоно.
3. `.env.local`-д байгаа бүх хувьсагчийг **Environment Variables** хэсэгт оруулна. `CF_API_TOKEN`-ийг оруулах шаардлагагүй.
4. Supabase-ийн Site URL болон Redirect URL-д Vercel-ийн хаягийг нэмнэ.

> Vercel Hobby багц нь арилжааны бус хэрэглээнд зориулагдсан. Жинхэнэ төлбөр авч эхлэхэд Pro руу шилжих эсвэл өөрийн сервер (Docker / Kubernetes) дээр `npm run build && npm start` хийж ажиллуулна.

---

## ⚠️ Аюулгүй байдал

- **Production дээр `PAYMENT_PROVIDER=mock` хэзээ ч бүү үлдээ.** Үлдээвэл хэн ч үнэгүй кино "худалдаж авах" боломжтой болно.
- `SUPABASE_SERVICE_ROLE_KEY` болон `CF_STREAM_SIGNING_JWK`-ийг browser рүү гаргаж болохгүй. `NEXT_PUBLIC_` угтвар хэзээ ч бүү тавь.
- Бүтэн кино бүрийг `protect` хийсэн эсэхээ `npm run stream -- list` командаар шалгана (🔒 гэж харагдах ёстой).
- Signed token нь линкийг хуваалцахаас хамгаална, гэхдээ дэлгэц бичихийг 100% хааж чадахгүй.

## Файлын бүтэц

```
app/
  page.tsx                      нүүр — киноны жагсаалт
  films/[slug]/page.tsx         киноны хуудас — трейлер эсвэл бүтэн кино
  login/page.tsx                и-мэйлээр нэвтрэх
  my-films/page.tsx             худалдаж авсан кинонууд
  api/checkout                  худалдан авалт эхлүүлэх
  api/purchases/[id]            төлбөрийн төлөв шалгах
  api/payments/mock             тест төлбөр
  api/payments/qpay/callback    QPay callback
  auth/callback, auth/signout   нэвтрэлт
components/BuyButton.tsx        төлбөрийн UI (тест / QPay QR)
lib/stream.ts                   Cloudflare Stream signed token
lib/qpay.ts                     QPay API
lib/payments.ts                 эрх шалгах, төлбөр батлах
supabase/schema.sql             DB бүтэц + RLS
scripts/stream-setup.mjs        Stream тохиргооны скрипт
```

## Дараагийн алхмууд

- Сарын эрх (subscription): `subscriptions` хүснэгт нэмж, `hasPaidAccess`-д шалгалт оруулах
- Админ хуудас: кино upload хийх (Cloudflare Direct Creator Upload)
- `/terms`, `/privacy` хуудсууд
- Үзэлтийн статистик (Stream Analytics)
