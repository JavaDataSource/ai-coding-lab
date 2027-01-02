/**
 * Image storage abstraction (research R6, FR-018/FR-052).
 * Ship a local filesystem driver now; a cloud (S3/R2) driver is reserved
 * behind the same interface and selected via IMAGE_STORAGE_DRIVER.
 */
import { createWriteStream } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

export interface PutResult {
  /** Publicly addressable URL for the stored object. */
  publicUrl: string;
}

export interface StorageProvider {
  put(key: string, body: Buffer | ReadableStream | string, contentType: string): Promise<PutResult>;
  getPublicUrl(key: string): string;
  delete(key: string): Promise<void>;
}

/** Generate a filesystem-safe upload key under the given storage root. */
export function uploadKeyForFile(filename: string, ext = "png"): string {
  const clean = filename.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80);
  return `${randomUUID()}-${clean}.${ext}`;
}

class LocalStorageProvider implements StorageProvider {
  private root: string;

  constructor() {
    this.root = process.env.UPLOADS_DIR ?? join(process.cwd(), "public", "uploads");
  }

  async put(key: string, body: Buffer | ReadableStream | string): Promise<PutResult> {
    await mkdir(this.root, { recursive: true });
    const target = join(this.root, key);

    if (Buffer.isBuffer(body) || typeof body === "string") {
      await writeFile(target, body);
    } else if (body instanceof ReadableStream) {
      const out = createWriteStream(target);
      const writer = out as NodeJS.WritableStream;
      for await (const chunk of body as AsyncIterable<Uint8Array>) {
        writer.write(chunk);
      }
      out.end();
      await new Promise<void>((resolve, reject) => {
        out.on("finish", () => resolve());
        out.on("error", reject);
      });
    } else {
      await writeFile(target, String(body));
    }

    return { publicUrl: this.getPublicUrl(key) };
  }

  getPublicUrl(key: string): string {
    return `/uploads/${key}`;
  }

  async delete(key: string): Promise<void> {
    await unlink(join(this.root, key), { force: true });
  }
}

/**
 * Reserved cloud driver. Selected when IMAGE_STORAGE_DRIVER === "s3".
 * Intentionally left as a stub in v1 — wire up S3/R2 here without changing callers.
 */
class CloudStorageProvider implements StorageProvider {
  async put(): Promise<PutResult> {
    throw new Error("Cloud storage driver is reserved but not implemented in v1.");
  }
  getPublicUrl(): string {
    throw new Error("Cloud storage driver is reserved but not implemented in v1.");
  }
  async delete(): Promise<void> {
    throw new Error("Cloud storage driver is reserved but not implemented in v1.");
  }
}

export function getStorage(): StorageProvider {
  const driver = process.env.IMAGE_STORAGE_DRIVER ?? "local";
  return driver === "s3" ? new CloudStorageProvider() : new LocalStorageProvider();
}
