import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import SearchEmpty from "@/components/posts/SearchEmpty";

// T018 — category page (FR-033).
export const revalidate = parseInt(process.env.ISR_REVALIDATE_SECONDS ?? "3600", 10);
export const dynamic = "force-static";

export async function generateMetadata({
  params,
}: {
  params: { category: string };
}): Promise<Metadata> {
  const category = await prisma.category.findUnique({ where: { slug: params.category } });
  return { title: category ? `Category: ${category.name} — WCF Blog` : "Category not found" };
}

export default async function CategoryPage({ params }: { params: { category: string } }) {
  const category = await prisma.category.findUnique({ where: { slug: params.category } });
  if (!category) notFound();

  const posts = await prisma.post.findMany({
    where: { status: "PUBLISHED", categoryId: category.id },
    orderBy: { publishedAt: { sort: "desc", nulls: "last" } },
    include: {
      author: { select: { name: true } },
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-8">
      <h1 className="mb-6 text-3xl font-bold">Category: {category.name}</h1>
      {posts.length === 0 ? (
        <SearchEmpty category={category.name} />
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
