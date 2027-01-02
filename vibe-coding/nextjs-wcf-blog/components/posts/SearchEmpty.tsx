// T020 — empty state for no-match searches/filters (edge case).
interface SearchEmptyProps {
  query?: string;
  tag?: string;
  category?: string;
}

export default function SearchEmpty({ query, tag, category }: SearchEmptyProps) {
  const reason = tag
    ? `tag "${tag}"`
    : category
      ? `category "${category}"`
      : query
        ? `keyword "${query}"`
        : "your criteria";
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="mb-2 text-lg font-medium text-gray-700">No articles found</p>
      <p className="text-sm text-gray-500">
        Nothing matches {reason}. Try a different search or filter.
      </p>
    </div>
  );
}
