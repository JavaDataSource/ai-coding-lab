"use client";

import { useState } from "react";

// T035 — tag CRUD client component (FR-023, SC-006).
// In-use tags return 409 TAG_IN_USE; the error is shown inline.

export interface TagItem {
  id: string;
  name: string;
  inUse: boolean;
}

export function TagManager({ initial }: { initial: TagItem[] }) {
  const [items, setItems] = useState(initial);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reload() {
    const res = await fetch("/api/tags");
    const data = await res.json();
    setItems(data.map((t: { id: string; name: string }) => ({ id: t.id, name: t.name, inUse: false })));
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/tags", {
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
      setError(d.error?.message ?? "Could not create tag.");
    }
  }

  async function remove(id: string) {
    setError(null);
    const res = await fetch(`/api/tags/${id}`, { method: "DELETE" });
    if (res.status === 409) {
      const d = await res.json();
      setError(d.error?.message ?? "Tag is in use and cannot be deleted.");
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
          placeholder="New tag name"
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
        {items.map((t) => (
          <li key={t.id} className="flex items-center justify-between px-4 py-3">
            <span>
              {t.name}
              {t.inUse && <span className="ml-2 text-xs text-gray-400">(in use)</span>}
            </span>
            <button onClick={() => remove(t.id)} className="text-sm text-red-600 hover:underline">
              Delete
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="px-4 py-3 text-sm text-gray-500">No tags yet.</li>}
      </ul>
    </div>
  );
}
