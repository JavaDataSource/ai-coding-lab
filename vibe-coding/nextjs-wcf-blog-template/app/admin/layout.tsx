import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/nextauth";
import { notFound } from "next/navigation";

// T036 — admin layout guard (edge case: unauthenticated/non-admin access).
// Role-gated at the route level; non-admins are redirected to /login.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as Record<string, unknown>)?.role;

  if (!session?.user?.id) redirect("/login");
  if (role !== "ADMIN") notFound(); // admins-only area; non-admins get a 404.

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4">
        <span className="text-lg font-bold text-gray-900">Admin Dashboard</span>
        <nav className="flex gap-4 text-sm">
          <a href="/admin" className="hover:underline">Dashboard</a>
          <a href="/admin/posts" className="hover:underline">Articles</a>
          <a href="/admin/comments" className="hover:underline">Comments</a>
          <a href="/admin/categories" className="hover:underline">Categories</a>
          <a href="/admin/tags" className="hover:underline">Tags</a>
          <a href="/admin/users" className="hover:underline">Users</a>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
