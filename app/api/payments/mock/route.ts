import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { getPurchase, markPaid, paymentProvider } from "@/lib/payments";

// ТЕСТ ГОРИМ: мөнгө авахгүйгээр төлбөрийг "төлөгдсөн" болгоно.
// PAYMENT_PROVIDER=mock үед л ажиллана. Production дээр qpay болгосон эсэхээ заавал шалга.
export async function POST(request: Request) {
  if (paymentProvider() !== "mock") {
    return NextResponse.json({ error: "Тест горим идэвхгүй" }, { status: 403 });
  }

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Нэвтэрнэ үү" }, { status: 401 });

  const { purchaseId } = (await request.json().catch(() => ({}))) as { purchaseId?: string };
  const purchase = purchaseId ? await getPurchase(purchaseId) : null;
  if (!purchase || purchase.user_id !== user.id || purchase.provider !== "mock") {
    return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  }

  await markPaid(purchase.id);
  return NextResponse.json({ status: "paid" });
}
