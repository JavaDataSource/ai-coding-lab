// Shared shape for comment rows returned by GET /api/comments.
// Author display is resolved server-side: account users expose `name`/`avatarUrl`,
// guest rows expose `name` (from guestName) with `avatarUrl: null` and
// `authorId: null` (guest) vs the user's id (account).
export interface CommentAuthor {
  name: string;
  avatarUrl: string | null;
  authorId: string | null; // null for guests
  guestEmail: string | null;
}

export interface CommentNode {
  id: string;
  body: string;
  createdAt: string;
  hidden: boolean;
  parentId: string | null;
  author: CommentAuthor;
  replies: CommentNode[];
}
