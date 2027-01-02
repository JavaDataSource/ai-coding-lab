import Link from "next/link";

// T011 — shared responsive nav (FR-050).
export default function Nav() {
  return (
    <nav className="flex items-center justify-between border-b border-gray-200 py-4 px-4 md:px-8">
      <Link href="/" className="text-lg font-bold tracking-tight">
        WCF Blog
      </Link>
      <div className="flex items-center gap-4 text-sm">
        <Link href="/tags" className="hover:underline">
          Tags
        </Link>
        <Link href="/categories" className="hover:underline">
          Categories
        </Link>
        <Link href="/about" className="hover:underline">
          About
        </Link>
      </div>
    </nav>
  );
}
