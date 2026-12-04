"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") ?? "/";

    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });

    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  if (sent) {
    return (
      <div className="form">
        <h1>И-мэйлээ шалгана уу</h1>
        <p className="notice">
          <strong>{email}</strong> хаяг руу нэвтрэх холбоос илгээлээ. Холбоосыг дарахад автоматаар нэвтэрнэ.
        </p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <h1>Нэвтрэх</h1>
      <p className="notice">И-мэйл хаягаа оруулбал нэвтрэх холбоос илгээнэ. Нууц үг хэрэггүй.</p>
      <input
        className="input"
        type="email"
        required
        placeholder="name@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button className="btn" type="submit" disabled={loading} style={{ width: "100%" }}>
        {loading ? "Илгээж байна..." : "Холбоос илгээх"}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
