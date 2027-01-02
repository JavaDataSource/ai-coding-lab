import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import SearchEmpty from "@/components/posts/SearchEmpty";

// T018 — tag page (FR-032).
export const revalidate = parseInt(process.env.ISR_REVALIDATE_SECONDS ?? "3600", 10);
export const dynamic = "force-static";

export async function generateMetadata({
  params,
}: {
  params: { tag: string };
}): Promise<Metadata> {
  const tag = await prisma.tag.findUnique({ where: { slug: params.tag } });
  return { title: tag ? `Tag: ${tag.name} — WCF Blog` : "Tag not found" };
}

export default async function TagPage({ params }: { params: { tag: string } }) {
  const tag = await prisma.tag.findUnique({ where: { slug: params.tag } });
  if (!tag) notFound();

  const posts = await prisma.post.findMany({
    where: { status: "PUBLISHED", tags: { some: { tagId: tag.id } } },
    orderBy: { publishedAt: { sort: "desc", nulls: "last" } },
    include: {
      author: { select: { name: true } },
      tags: { include: { tag: true } },
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-8">
      <h1 className="mb-6 text-3xl font-bold">Tag: {tag.name}</h1>
      {posts.length === 0 ? (
        <SearchEmpty tag={tag.name} />
      ) : (
        <div className="space-y-6">
          {posts.map((p) => (
            <div key={p.id} className="border-b border-gray-100 pb-4">
              <h2 className="text-lg font-bold">
                <Link href={`/posts/${p.slug}`} className="hover:underline">
                  {p.title}
                </Link>
              </h2>
              <p className="text-xs text-gray-500">
                {p.author.name} · {p.publishedAt?.toLocaleDateString() ?? "—"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
