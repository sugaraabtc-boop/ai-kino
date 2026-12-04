import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { getPurchase, syncQpayPurchase } from "@/lib/payments";

// Browser 3 секунд тутам дуудаж төлбөр орсон эсэхийг шалгана.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Нэвтэрнэ үү" }, { status: 401 });

  const { id } = await params;
  const purchase = await getPurchase(id);
  if (!purchase || purchase.user_id !== user.id) {
    return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  }

  try {
    const status = await syncQpayPurchase(purchase);
    return NextResponse.json({ status });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ status: purchase.status });
  }
}
