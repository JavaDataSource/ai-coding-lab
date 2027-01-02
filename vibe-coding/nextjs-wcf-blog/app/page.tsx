import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";

// T016/T030 — home page with ISR (FR-030/FR-051).
export const revalidate = parseInt(process.env.ISR_REVALIDATE_SECONDS ?? "3600", 10);
export const dynamic = "force-static";
export const revalidateTag = "posts";

export const metadata: Metadata = {
  title: "WCF Blog — Latest Articles",
  description: "Browse the most recent published articles.",
};

interface HomeProps {
  params: { page?: string };
}

export default async function Home({ params }: HomeProps) {
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const pageSize = 10;
  const where = { status: "PUBLISHED" as const };

  const [total, posts] = await prisma.$transaction([
    prisma.post.count({ where }),
    prisma.post.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { publishedAt: { sort: "desc", nulls: "last" } },
      include: {
        author: { select: { name: true, avatarUrl: true } },
        tags: { include: { tag: true } },
      },
    }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-8">
      <h1 className="mb-8 text-3xl font-bold">Latest articles</h1>
      {posts.length === 0 ? (
        <p className="text-gray-500">No published articles yet.</p>
      ) : (
        <div>
          {posts.map((post) => (
            <PostRow key={post.id} post={post} />
          ))}
        </div>
      )}
      {totalPages > 1 && (
        <nav className="mt-8 flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={n === 1 ? "/?page=1" : `/?page=${n}`}
              className={`rounded px-3 py-1 text-sm ${
                n === page ? "bg-blue-600 text-white" : "bg-gray-100 hover:bg-gray-200"
              }`}
            >
              {n}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

function PostRow({
  post,
}: {
  post: {
    slug: string;
    title: string;
    summary: string | null;
    coverImage: string | null;
    publishedAt: Date | null;
    viewCount: number;
    author: { name: string; avatarUrl: string | null };
    tags: { tag: { name: string; slug: string } }[];
  };
}) {
  return (
    <article className="mb-8 border-b border-gray-100 pb-6">
      {post.coverImage && (
        <img src={post.coverImage} alt={post.title} className="mb-4 h-48 w-full rounded object-cover" />
      )}
      <h2 className="mb-2 text-xl font-bold">
        <Link href={`/posts/${post.slug}`} className="hover:underline">
          {post.title}
        </Link>
      </h2>
      {post.summary && <p className="mb-2 text-gray-600">{post.summary}</p>}
      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span>{post.author.name}</span>
        {post.publishedAt && <span>{post.publishedAt.toLocaleDateString()}</span>}
        <span>{post.viewCount} views</span>
      </div>
      {post.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {post.tags.map(({ tag }) => (
            <Link
              key={tag.slug}
              href={`/tags/${tag.slug}`}
              className="rounded-full bg-gray-100 px-2 py-0.5 text-xs hover:bg-gray-200"
            >
              {tag.name}
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}
