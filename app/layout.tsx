import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI KINO — AI-аар бүтээсэн кинонууд",
  description: "AI-аар бүтээсэн кино онлайн үзэх",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();

  return (
    <html lang="mn">
      <body>
        <header className="header">
          <div className="container">
            <Link href="/" className="logo">
              AI<span>KINO</span>
            </Link>
            <nav className="nav">
              <Link href="/">Нүүр</Link>
              {user ? (
                <>
                  <Link href="/my-films">Миний кинонууд</Link>
                  <form action="/auth/signout" method="post">
                    <button className="link-btn" type="submit">Гарах</button>
                  </form>
                </>
              ) : (
                <Link href="/login">Нэвтрэх</Link>
              )}
            </nav>
          </div>
        </header>

        <main className="container">{children}</main>

        <footer className="footer">
          <div className="container">© {new Date().getFullYear()} AI KINO</div>
        </footer>
      </body>
    </html>
  );
}
