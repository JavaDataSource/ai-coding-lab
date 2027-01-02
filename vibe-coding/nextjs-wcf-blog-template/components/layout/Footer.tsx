// T011 — shared footer (FR-050).
export default function Footer() {
  return (
    <footer className="border-t border-gray-200 py-6 px-4 md:px-8 text-sm text-gray-500">
      © {new Date().getFullYear()} WCF Blog. All rights reserved.
    </footer>
  );
}
