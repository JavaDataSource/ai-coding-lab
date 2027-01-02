"use client";

import { useState, FormEvent } from "react";
import { MarkdownRenderer } from "@/components/posts/MarkdownPreview";
import { useMarkdownPreview } from "@/hooks/useMarkdownPreview";

// T029 — post editor with Markdown + live preview (FR-010).
// Used on the admin new/edit post pages.

export interface PostFormValues {
  title: string;
  content: string;
  summary: string;
  coverImage: string;
  categoryId: string;
  tagIds: string[];
  seoTitle: string;
  seoDescription: string;
  seoImage: string;
  status: string;
}

export interface PostEditorProps {
  initial?: Partial<PostFormValues>;
  categories: { id: string; name: string }[];
  tags: { id: string; name: string }[];
  onSubmit: (values: PostFormValues) => Promise<void>;
  submitLabel?: string;
}

export default function PostEditor({
  initial,
  categories,
  tags,
  onSubmit,
  submitLabel = "Save",
}: PostEditorProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [coverImage, setCoverImage] = useState(initial?.coverImage ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [tagIds, setTagIds] = useState<string[]>(initial?.tagIds ?? []);
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");
  const [seoImage, setSeoImage] = useState(initial?.seoImage ?? "");
  const [status, setStatus] = useState(initial?.status ?? "DRAFT");
  const [content, setContent] = useState(initial?.content ?? "");
  const { preview } = useMarkdownPreview(content);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleTag(id: string) {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        title,
        content,
        summary,
        coverImage,
        categoryId,
        tagIds,
        seoTitle,
        seoDescription,
        seoImage,
        status,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-2">
      {/* Left: form fields */}
      <div className="space-y-4">
        <Field label="Title">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required className={inputCls} />
        </Field>
        <Field label="Summary">
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} className={inputCls} />
        </Field>
        <Field label="Cover image URL">
          <input value={coverImage} onChange={(e) => setCoverImage(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Category">
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputCls}>
            <option value="">— select —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tags">
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTag(t.id)}
                className={`rounded-full px-3 py-1 text-xs ${
                  tagIds.includes(t.id) ? "bg-blue-600 text-white" : "bg-gray-100 hover:bg-gray-200"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="SEO Title">
            <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inputCls} />
          </Field>
          <Field label="SEO Description">
            <input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className={inputCls} />
          </Field>
          <Field label="SEO Image">
            <input value={seoImage} onChange={(e) => setSeoImage(e.target.value)} className={inputCls} />
          </Field>
        </div>
        <Field label="Markdown content">
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={12} className={inputCls + " font-mono"} />
        </Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={saving} className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>

      {/* Right: live preview */}
      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-500">Live preview</h3>
        <div className="min-h-[300px] rounded border border-gray-200 p-4 text-sm">
          {content ? <MarkdownRenderer source={preview} /> : <p className="text-gray-400">Start typing to preview…</p>}
        </div>
      </div>
    </form>
  );
}

const inputCls =
  "w-full rounded border border-gray-300 p-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}
