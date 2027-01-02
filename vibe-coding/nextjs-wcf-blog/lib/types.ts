import { type Prisma } from "@prisma/client";
import type { Role } from "@prisma/client";

export type User = { id: string; email: string | null; name: string; role: Role; avatarUrl: string | null };

export type Post = Prisma.PostGetPayload<{}>;
