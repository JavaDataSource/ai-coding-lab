import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeSanitize from "rehype-sanitize";

// T010 — Markdown rendering (research R1, FR-010).
// Used server-side (article detail) and client-side (editor preview).
// react-markdown + remark-gfm + rehype-slug + rehype-sanitize for XSS safety.

export interface MarkdownRendererProps {
  source: string;
  className?: string;
}

export function MarkdownRenderer({ source, className }: MarkdownRendererProps) {
  return (
    <div className={className}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, [rehypeSanitize]]}
        components={{
          a: ({ href, ...props }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
          ),
        }}
      >
        {source}
      </Markdown>
    </div>
  );
}
