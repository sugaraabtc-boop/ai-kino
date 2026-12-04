// Худалдан авалт ба үзэх эрхийн логик. Зөвхөн сервер дээр ажиллана.
import { createAdminClient } from "@/lib/supabase/admin";
import { isInvoicePaid } from "@/lib/qpay";

export type Provider = "mock" | "qpay";

export function paymentProvider(): Provider {
  return process.env.PAYMENT_PROVIDER === "qpay" ? "qpay" : "mock";
}

export type Purchase = {
  id: string;
  user_id: string;
  film_id: string;
  amount_mnt: number;
  provider: Provider;
  provider_invoice_id: string | null;
  status: "pending" | "paid" | "failed" | "cancelled";
};

/** Хэрэглэгч энэ киног төлж авсан эсэх. */
export async function hasPaidAccess(userId: string, filmId: string) {
  const { data } = await createAdminClient()
    .from("purchases")
    .select("id")
    .eq("user_id", userId)
    .eq("film_id", filmId)
    .eq("status", "paid")
    .limit(1);
  return (data?.length ?? 0) > 0;
}

export async function getPurchase(id: string): Promise<Purchase | null> {
  const { data } = await createAdminClient().from("purchases").select("*").eq("id", id).maybeSingle();
  return (data as Purchase | null) ?? null;
}

/** pending → paid. Зөвхөн pending үед шинэчилдэг тул давхар дуудахад аюулгүй. */
export async function markPaid(purchaseId: string) {
  await createAdminClient()
    .from("purchases")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", purchaseId)
    .eq("status", "pending");
}

/** QPay нэхэмжлэхийг шалгаад төлөгдсөн бол paid болгоно. Шинэ төлөвийг буцаана. */
export async function syncQpayPurchase(p: Purchase): Promise<Purchase["status"]> {
  if (p.status !== "pending" || p.provider !== "qpay" || !p.provider_invoice_id) return p.status;
  if (await isInvoicePaid(p.provider_invoice_id, p.amount_mnt)) {
    await markPaid(p.id);
    return "paid";
  }
  return "pending";
}
