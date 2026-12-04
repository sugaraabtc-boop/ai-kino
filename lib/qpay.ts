// QPay merchant API (v2). Merchant гэрээ хийхэд QPay-ээс өгөх баримт бичигтэй
// endpoint, талбаруудыг тулгаж шалгаарай.

const BASE = process.env.QPAY_BASE_URL ?? "https://merchant-sandbox.qpay.mn/v2";

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;

  const basic = Buffer.from(`${process.env.QPAY_USERNAME}:${process.env.QPAY_PASSWORD}`).toString("base64");
  const res = await fetch(`${BASE}/auth/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`QPay auth амжилтгүй: ${res.status}`);
  const data = (await res.json()) as { access_token: string; expires_in?: number };

  // expires_in нь зарим хувилбарт unix хугацаа, заримд секунд байдаг тул аюулгүйгээр 50 минут гэж үзнэ
  cachedToken = { value: data.access_token, expiresAt: Date.now() + 50 * 60_000 };
  return cachedToken.value;
}

async function qpay<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`QPay ${path} алдаа: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export type QpayInvoice = {
  invoice_id: string;
  qr_text: string;
  qr_image: string; // base64 PNG
  qPay_shortUrl?: string;
  urls?: { name: string; description: string; logo: string; link: string }[];
};

export function createInvoice(args: {
  purchaseId: string;
  amount: number;
  description: string;
  callbackUrl: string;
}) {
  return qpay<QpayInvoice>("/invoice", {
    invoice_code: process.env.QPAY_INVOICE_CODE,
    sender_invoice_no: args.purchaseId,
    invoice_receiver_code: "terminal",
    invoice_description: args.description,
    amount: args.amount,
    callback_url: args.callbackUrl,
  });
}

/** Нэхэмжлэх бүрэн төлөгдсөн эсэхийг QPay-ээс шалгана. Callback-д хэзээ ч шууд итгэхгүй. */
export async function isInvoicePaid(invoiceId: string, expectedAmount: number) {
  const data = await qpay<{
    count: number;
    paid_amount?: number;
    rows?: { payment_status: string; payment_amount: number | string }[];
  }>("/payment/check", {
    object_type: "INVOICE",
    object_id: invoiceId,
    offset: { page_number: 1, page_limit: 100 },
  });

  const paid = (data.rows ?? [])
    .filter((r) => r.payment_status === "PAID")
    .reduce((sum, r) => sum + Number(r.payment_amount), 0);

  return paid >= expectedAmount;
}
