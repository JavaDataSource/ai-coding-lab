// T016 — home page card component.
interface PostCardProps {
  title: string;
  summary?: string | null;
  coverImage?: string | null;
  slug: string;
  tags: { tag: { name: string; slug: string } }[];
  publishedAt?: Date | null;
  viewCount?: number;
  author?: { name: string };
}

export default function PostCard({
  title,
  summary,
  coverImage,
  slug,
  tags,
  publishedAt,
  viewCount,
  author,
}: PostCardProps) {
  return (
    <article className="mb-8 border-b border-gray-100 pb-6">
      {coverImage && (
        <img
          src={coverImage}
          alt={title}
          className="mb-4 h-48 w-full rounded object-cover"
        />
      )}
      <h2 className="mb-2 text-xl font-bold">
        <a href={`/posts/${slug}`} className="hover:underline">
          {title}
        </a>
      </h2>
      {summary && <p className="mb-2 text-gray-600">{summary}</p>}
      <div className="flex items-center gap-4 text-xs text-gray-500">
        {author && <span>{author.name}</span>}
        {publishedAt && <span>{publishedAt.toLocaleDateString()}</span>}
        {typeof viewCount === "number" && <span>{viewCount} views</span>}
      </div>
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {tags.map(({ tag }) => (
            <a
              key={tag.slug}
              href={`/tags/${tag.slug}`}
              className="rounded-full bg-gray-100 px-2 py-0.5 text-xs hover:bg-gray-200"
            >
              {tag.name}
            </a>
          ))}
        </div>
      )}
    </article>
  );
}
