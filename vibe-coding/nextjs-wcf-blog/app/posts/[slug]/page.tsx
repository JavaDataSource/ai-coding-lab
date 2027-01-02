import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/nextauth";
import type { Metadata } from "next";
import { MarkdownRenderer } from "@/components/posts/MarkdownPreview";
import CommentList from "@/components/comments/CommentList";
import CommentForm from "@/components/comments/CommentForm";

// T017 — article detail (FR-017/FR-031, research R8).
// Renders Markdown, shows author/publish time/tags/view count, sets SEO metadata.
export const revalidate = parseInt(process.env.ISR_REVALIDATE_SECONDS ?? "3600", 10);
export const dynamic = "force-static";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const post = await prisma.post.findUnique({ where: { slug: params.slug } });
  if (!post) return { title: "Post not found" };

  const ogImage = post.seoImage || post.coverImage || undefined;
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.summary || undefined,
    openGraph: {
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.summary || undefined,
      images: ogImage ? [{ url: ogImage }] : undefined,
      type: "article",
    },
  };
}

export default async function PostDetail({ params }: { params: { slug: string } }) {
  const post = await prisma.post.findUnique({
    where: { slug: params.slug },
    include: {
      author: { select: { id: true, name: true, avatarUrl: true } },
      category: true,
      tags: { include: { tag: true } },
      comments: {
        where: { hidden: false },
        include: { author: { select: { id: true, name: true, avatarUrl: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!post) notFound();

  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as Record<string, unknown>)?.role === "ADMIN";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-8">
      <article>
        <h1 className="mb-2 text-3xl font-bold">{post.title}</h1>
        <div className="mb-6 flex flex-wrap items-center gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-2">
            {post.author.avatarUrl && (
              <img src={post.author.avatarUrl} alt="" className="h-6 w-6 rounded-full" />
            )}
            {post.author.name}
          </span>
          {post.publishedAt && <time>{post.publishedAt.toLocaleDateString()}</time>}
          <span>{post.viewCount} views</span>
          {post.category && (
            <Link href={`/categories/${post.category.slug}`} className="hover:underline">
              {post.category.name}
            </Link>
          )}
        </div>
        {post.coverImage && (
          <img src={post.coverImage} alt={post.title} className="mb-6 h-64 w-full rounded object-cover" />
        )}
        <div className="prose prose-lg max-w-none">
          <MarkdownRenderer source={post.content} />
        </div>
        {post.tags.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-1">
            {post.tags.map(({ tag }) => (
              <Link
                key={tag.id}
                href={`/tags/${tag.slug}`}
                className="rounded-full bg-gray-100 px-2 py-0.5 text-xs hover:bg-gray-200"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        )}
      </article>

      <section className="mt-10">
        <CommentList
          comments={post.comments as unknown as {
            id: string;
            body: string;
            createdAt: string;
            author: { name: string; avatarUrl?: string | null };
          }[]}
          isAdmin={!!isAdmin}
        />
        <div className="mt-6">
          <CommentForm postId={post.id} isAdmin={!!isAdmin} />
        </div>
      </section>
    </div>
  );
}
