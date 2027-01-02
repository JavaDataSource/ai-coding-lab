import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="mb-2 text-5xl font-bold text-gray-900">404</h1>
      <p className="mb-6 text-gray-600">
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link href="/" className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
        Back to home
      </Link>
    </div>
  );
}
