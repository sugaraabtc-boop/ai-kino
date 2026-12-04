"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type CheckoutResult =
  | { alreadyOwned: true }
  | { purchaseId: string; provider: "mock" }
  | {
      purchaseId: string;
      provider: "qpay";
      qrImage: string;
      shortUrl: string | null;
      bankLinks: { name: string; link: string; logo: string }[];
    };

export default function BuyButton(props: { filmId: string; priceLabel: string; loggedIn: boolean; slug: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);

  // QPay: төлбөр орсон эсэхийг 3 секунд тутам шалгана
  useEffect(() => {
    if (!checkout || !("provider" in checkout) || checkout.provider !== "qpay") return;
    const id = checkout.purchaseId;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/purchases/${id}`, { cache: "no-store" });
      if (!res.ok) return;
      const { status } = (await res.json()) as { status: string };
      if (status === "paid") {
        clearInterval(timer);
        router.refresh();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [checkout, router]);

  if (!props.loggedIn) {
    return (
      <div className="pay-box">
        <p>Энэ киног үзэхийн тулд нэвтэрнэ үү.</p>
        <Link className="btn" href={`/login?next=/films/${props.slug}`}>
          Нэвтрэх
        </Link>
      </div>
    );
  }

  async function startCheckout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filmId: props.filmId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Алдаа гарлаа");
      if ("alreadyOwned" in data) {
        router.refresh();
        return;
      }
      setCheckout(data as CheckoutResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }

  async function confirmMock(purchaseId: string) {
    setLoading(true);
    const res = await fetch("/api/payments/mock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purchaseId }),
    });
    setLoading(false);
    if (res.ok) router.refresh();
    else setError("Тест төлбөр амжилтгүй");
  }

  // 1) Худалдан авах товч
  if (!checkout || !("provider" in checkout)) {
    return (
      <div className="pay-box">
        <p>Бүтэн киног үзэх: <strong>{props.priceLabel}</strong></p>
        <button className="btn" onClick={startCheckout} disabled={loading}>
          {loading ? "Түр хүлээнэ үү..." : "Худалдаж авах"}
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  // 2a) Тест горим
  if (checkout.provider === "mock") {
    return (
      <div className="pay-box">
        <p><strong>Тест горим</strong></p>
        <p className="notice">Жинхэнэ мөнгө авахгүй. Товч дарахад төлбөр төлөгдсөн гэж тооцогдоно.</p>
        <button className="btn" onClick={() => confirmMock(checkout.purchaseId)} disabled={loading}>
          Тест төлбөр төлөх ({props.priceLabel})
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  // 2b) QPay
  return (
    <div className="pay-box">
      <p><strong>QPay-ээр төлөх: {props.priceLabel}</strong></p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="qr" src={`data:image/png;base64,${checkout.qrImage}`} alt="QPay QR" />
      <p className="notice">Банкны аппаараа QR уншуулна уу. Төлбөр ормогц кино автоматаар нээгдэнэ.</p>
      {checkout.bankLinks.length > 0 && (
        <div className="banks">
          {checkout.bankLinks.map((b) => (
            <a key={b.name + b.link} href={b.link}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.logo} alt="" />
              {b.name}
            </a>
          ))}
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
