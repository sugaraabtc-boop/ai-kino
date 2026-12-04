import { NextResponse } from "next/server";
import { getPurchase, syncQpayPurchase } from "@/lib/payments";

// QPay төлбөр орсны дараа энэ URL-ийг дуудна.
// Callback-ийг хэн ч дуудаж болох тул түүнд итгэхгүй: QPay API-аас төлөгдсөн эсэхийг дахин шалгана.
async function handle(request: Request) {
  const purchaseId = new URL(request.url).searchParams.get("purchase_id");
  if (purchaseId) {
    const purchase = await getPurchase(purchaseId);
    if (purchase) {
      try {
        await syncQpayPurchase(purchase);
      } catch (e) {
        console.error("QPay callback шалгалт амжилтгүй", e);
      }
    }
  }
  return new NextResponse("SUCCESS", { status: 200 });
}

export const GET = handle;
export const POST = handle;
