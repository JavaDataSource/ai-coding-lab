import type { Metadata } from "next";

// T019 — static about page (FR-034). Content is admin-authored via this file.
export const metadata: Metadata = {
  title: "About — WCF Blog",
  description: "About this blog and its author.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-8">
      <h1 className="mb-4 text-3xl font-bold">About</h1>
      <div className="prose max-w-none text-gray-700">
        <p>
          Welcome to the WCF Blog. This is a full-featured personal blogging
          platform built with Next.js, Prisma, and PostgreSQL, featuring a
          Markdown editor with live preview, role-based access control, tags and
          categories, comments, and incremental static regeneration.
        </p>
        <p>
          Use this page to tell readers about the blog, the author, or anything
          else you like. Edit <code>app/about/page.tsx</code> to update the
          content.
        </p>
      </div>
    </div>
  );
}
