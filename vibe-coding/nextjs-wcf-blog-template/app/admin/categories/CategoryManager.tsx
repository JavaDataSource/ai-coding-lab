"use client";

import { useState } from "react";

// T035 — category CRUD client component (FR-022, SC-006).
// In-use categories return 409 CATEGORY_IN_USE; the error is shown inline.

export interface CategoryItem {
  id: string;
  name: string;
  inUse: boolean;
}

export function CategoryManager({ initial }: { initial: CategoryItem[] }) {
  const [items, setItems] = useState(initial);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reload() {
    const res = await fetch("/api/categories");
    const data = await res.json();
    setItems(data.map((c: { id: string; name: string }) => ({ id: c.id, name: c.name, inUse: false })));
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setBusy(false);
    if (res.ok) {
      setName("");
      await reload();
    } else {
      const d = await res.json();
      setError(d.error?.message ?? "Could not create category.");
    }
  }

  async function remove(id: string) {
    setError(null);
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (res.status === 409) {
      const d = await res.json();
      setError(d.error?.message ?? "Category is in use and cannot be deleted.");
      return;
    }
    if (res.ok) await reload();
    else {
      const d = await res.json().catch(() => null);
      setError(d?.error?.message ?? "Delete failed.");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New category name"
          className="rounded border border-gray-300 p-2 text-sm"
        />
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="divide-y rounded border">
        {items.map((c) => (
          <li key={c.id} className="flex items-center justify-between px-4 py-3">
            <span>{c.name}</span>
            <button
              onClick={() => remove(c.id)}
              className="text-sm text-red-600 hover:underline"
            >
              Delete
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="px-4 py-3 text-sm text-gray-500">No categories yet.</li>}
      </ul>
    </div>
  );
}
