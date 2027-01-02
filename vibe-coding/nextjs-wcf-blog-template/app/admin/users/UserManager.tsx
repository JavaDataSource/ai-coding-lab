"use client";

import { useState } from "react";

// T035 — user role management client component (FR-044, T034).
export interface UserItem {
  id: string;
  name: string;
  email: string | null;
  role: string;
}

export function UserManager({ initial }: { initial: UserItem[] }) {
  const [users, setUsers] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function changeRole(userId: string, role: string) {
    setError(null);
    const res = await fetch(`/api/users/${userId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error?.message ?? "Role change failed.");
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b bg-gray-100 text-left">
            <th className="px-3 py-2">Name</th>
            <th className="px-3 py-2">Email</th>
            <th className="px-3 py-2">Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b">
              <td className="px-3 py-2">{u.name}</td>
              <td className="px-3 py-2 text-gray-600">{u.email ?? "—"}</td>
              <td className="px-3 py-2">
                <select
                  value={u.role}
                  onChange={(e) => changeRole(u.id, e.target.value)}
                  className="rounded border border-gray-300 p-1 text-sm"
                >
                  <option value="READER">Reader</option>
                  <option value="AUTHOR">Author</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
