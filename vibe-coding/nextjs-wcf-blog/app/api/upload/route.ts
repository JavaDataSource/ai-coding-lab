import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";
import { getStorage, uploadKeyForFile } from "@/lib/storage";

// FR-018/FR-052 — POST /api/upload.
// Authors/admins upload a cover image; the storage driver (local now, cloud
// reserved via T009) persists it and returns a public URL.
const uploadSchema = z.object({ filename: z.string().max(200) });

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role === "READER") {
    return apiError(ERRORS.FORBIDDEN, "Readers cannot upload images.", 403);
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return apiError(ERRORS.BAD_REQUEST, "A file is required (field: file).", 400);
  }
  if (file.size > MAX_BYTES) {
    return apiError(ERRORS.BAD_REQUEST, "File exceeds the 5 MB limit.", 400);
  }

  const parsed = uploadSchema.safeParse({ filename: file.name });
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid filename", 400);
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const key = uploadKeyForFile(parsed.data.filename, extFromMime(file.type));
    const storage = getStorage();
    const { publicUrl } = await storage.put(key, bytes, file.type);
    return NextResponse.json({ url: publicUrl, key }, { status: 201 });
  } catch (e) {
    console.error("upload failed", e);
    return apiError(ERRORS.INTERNAL, "Image upload failed. Please try again.", 500);
  }
}

function extFromMime(mime: string): string {
  const map: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
  };
  return map[mime] ?? "png";
}
