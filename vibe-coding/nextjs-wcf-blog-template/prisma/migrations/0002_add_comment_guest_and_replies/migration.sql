-- Add guest fields and nested-reply self-relation to the Comment table.
-- All changes are additive (no data backfill, no drops).

-- Make authorId nullable so guest comments have no User row.
ALTER TABLE "Comment" ALTER COLUMN "authorId" DROP NOT NULL;

-- Guest identity stored on the comment itself.
ALTER TABLE "Comment" ADD COLUMN "guestName" TEXT;
ALTER TABLE "Comment" ADD COLUMN "guestEmail" TEXT;

-- Nested replies via a self-relation.
ALTER TABLE "Comment" ADD COLUMN "parentId" TEXT;

-- Index for reply lookups.
CREATE INDEX "Comment_parentId_idx" ON "Comment"("parentId");

-- Self-relation foreign key.
ALTER TABLE "Comment"
  ADD CONSTRAINT "Comment_parentId_fkey"
  FOREIGN KEY ("parentId")
  REFERENCES "Comment"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
