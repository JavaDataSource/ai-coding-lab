import { prisma } from "@/lib/prisma";
import { UserManager } from "@/app/admin/users/UserManager";

// T035 — admin user manager (FR-044, T034).
export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Users</h1>
      <UserManager initial={users} />
    </div>
  );
}
