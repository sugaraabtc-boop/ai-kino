import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty">
      <h2>Хуудас олдсонгүй</h2>
      <Link className="btn secondary" href="/">Нүүр хуудас руу буцах</Link>
    </div>
  );
}
