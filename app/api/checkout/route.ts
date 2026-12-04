import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasPaidAccess, paymentProvider } from "@/lib/payments";
import { createInvoice } from "@/lib/qpay";

// Киног худалдан авах: pending purchase үүсгээд (QPay бол) нэхэмжлэх гаргана.
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Нэвтэрнэ үү" }, { status: 401 });

  const { filmId } = (await request.json().catch(() => ({}))) as { filmId?: string };
  if (!filmId) return NextResponse.json({ error: "filmId шаардлагатай" }, { status: 400 });

  const admin = createAdminClient();
  const { data: film } = await admin
    .from("films")
    .select("id, title, price_mnt")
    .eq("id", filmId)
    .eq("published", true)
    .maybeSingle();
  if (!film) return NextResponse.json({ error: "Кино олдсонгүй" }, { status: 404 });

  if (film.price_mnt === 0 || (await hasPaidAccess(user.id, film.id))) {
    return NextResponse.json({ alreadyOwned: true });
  }

  const provider = paymentProvider();
  const { data: purchase, error } = await admin
    .from("purchases")
    .insert({ user_id: user.id, film_id: film.id, amount_mnt: film.price_mnt, provider })
    .select("id")
    .single();
  if (error || !purchase) {
    return NextResponse.json({ error: "Захиалга үүсгэж чадсангүй" }, { status: 500 });
  }

  if (provider === "mock") {
    return NextResponse.json({ purchaseId: purchase.id, provider });
  }

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;
    const invoice = await createInvoice({
      purchaseId: purchase.id,
      amount: film.price_mnt,
      description: `AI кино: ${film.title}`.slice(0, 100),
      callbackUrl: `${siteUrl}/api/payments/qpay/callback?purchase_id=${purchase.id}`,
    });

    await admin.from("purchases").update({ provider_invoice_id: invoice.invoice_id }).eq("id", purchase.id);

    return NextResponse.json({
      purchaseId: purchase.id,
      provider,
      qrImage: invoice.qr_image,
      shortUrl: invoice.qPay_shortUrl ?? null,
      bankLinks: (invoice.urls ?? []).map((u) => ({ name: u.description || u.name, link: u.link, logo: u.logo })),
    });
  } catch (e) {
    console.error(e);
    await admin.from("purchases").update({ status: "failed" }).eq("id", purchase.id);
    return NextResponse.json({ error: "QPay нэхэмжлэх үүсгэж чадсангүй" }, { status: 502 });
  }
}
