-- AI кино сайт: өгөгдлийн сангийн бүтэц
-- Supabase → SQL Editor дээр бүтнээр нь ажиллуулна.

create extension if not exists pgcrypto;

-- ===================== КИНО =====================
create table if not exists public.films (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,            -- URL: /films/<slug>
  title               text not null,
  description         text,
  poster_url          text,                            -- хоосон бол трейлерийн зургийг ашиглана
  stream_uid          text not null,                   -- бүтэн кино (Cloudflare Stream, requireSignedURLs = true)
  trailer_stream_uid  text,                            -- трейлер (нээлттэй, signed биш)
  duration_min        int,
  price_mnt           int not null default 0 check (price_mnt >= 0),  -- 0 бол үнэгүй
  published           boolean not null default false,
  created_at          timestamptz not null default now()
);

-- ===================== ХУДАЛДАН АВАЛТ =====================
create table if not exists public.purchases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users(id) on delete cascade,
  film_id              uuid not null references public.films(id) on delete restrict,
  amount_mnt           int not null,
  provider             text not null check (provider in ('mock', 'qpay')),
  provider_invoice_id  text,
  status               text not null default 'pending'
                         check (status in ('pending', 'paid', 'failed', 'cancelled')),
  paid_at              timestamptz,
  created_at           timestamptz not null default now()
);

create index if not exists purchases_user_film_paid
  on public.purchases (user_id, film_id) where status = 'paid';

-- ===================== ХАНДАЛТЫН ДҮРЭМ (RLS) =====================
alter table public.films     enable row level security;
alter table public.purchases enable row level security;

-- Нийтлэгдсэн киног хэн ч харж болно.
-- (stream_uid нээлттэй харагдана, гэхдээ видео signed token-гүйгээр тоглогдохгүй.)
drop policy if exists "published films are public" on public.films;
create policy "published films are public"
  on public.films for select
  using (published);

-- Хэрэглэгч зөвхөн өөрийн худалдан авалтыг харна.
drop policy if exists "users read own purchases" on public.purchases;
create policy "users read own purchases"
  on public.purchases for select
  using (auth.uid() = user_id);

-- insert/update дүрэм байхгүй: зөвхөн сервер (service role) бичнэ.

-- ===================== ЖИШЭЭ КИНО =====================
-- Cloudflare Stream-д upload хийсний дараа UID-уудаа тавиад ажиллуулна:
--
-- insert into public.films (slug, title, description, stream_uid, trailer_stream_uid, duration_min, price_mnt, published)
-- values (
--   'anhny-kino',
--   'Анхны AI кино',
--   'Туршилтын богино хэмжээний AI кино.',
--   '<БҮТЭН_КИНОНЫ_UID>',
--   '<ТРЕЙЛЕРИЙН_UID>',
--   12,
--   3000,
--   true
-- );
