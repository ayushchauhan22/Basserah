import { randomUUID } from "crypto";
import type { Request, Response, NextFunction } from "express";
import { ImageModel } from "./mongo";

// Uploaded photos live in the database, because free servers lose their files on every restart.
// Without a database (local try-out) they stay in memory, like the rest of the data.
type StoredImage = { path: string; contentType: string; size: number; data: Buffer };
const memory = new Map<string, StoredImage>();

const MAX_TOTAL_BYTES = 250 * 1024 * 1024; // the free database holds 512 MB, shared with other apps

// The type comes from the file's own bytes: its name and the browser's label can't be trusted
function detectType(data: Buffer): { extension: string; contentType: string } | undefined {
  if (data.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return { extension: "png", contentType: "image/png" };
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { extension: "jpg", contentType: "image/jpeg" };
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return { extension: "webp", contentType: "image/webp" };
  return undefined;
}

async function totalBytes(): Promise<number> {
  const [result] = await ImageModel.aggregate([
    { $match: { size: { $gt: 0 } } },
    { $project: { _id: 0, size: 1 } },
    { $group: { _id: null, total: { $sum: "$size" } } },
  ]);
  return result?.total ?? 0;
}

/** Stores the photos and returns their addresses. */
export async function saveImages(folder: "rooms" | "roomrequests", files: Express.Multer.File[]): Promise<string[]> {
  const id = randomUUID();
  const images = files.map((file): StoredImage => {
    const type = detectType(file.buffer);
    if (!type) throw Object.assign(new Error("Only JPEG, PNG and WebP photos are allowed"), { status: 400 });
    return {
      path: `/${folder}/${id}/image-${randomUUID()}.${type.extension}`,
      contentType: type.contentType,
      size: file.size,
      data: file.buffer,
    };
  });

  if (!process.env.MONGODB_URI) {
    images.forEach((image) => memory.set(image.path, image));
  } else {
    const added = images.reduce((sum, image) => sum + image.size, 0);
    if ((await totalBytes()) + added > MAX_TOTAL_BYTES) {
      throw Object.assign(new Error("There is no room for more photos right now"), { status: 507 });
    }
    await ImageModel.insertMany(images);
  }
  return images.map((image) => image.path);
}

export async function deleteImages(paths: string[] = []): Promise<void> {
  if (!process.env.MONGODB_URI) paths.forEach((path) => memory.delete(path));
  else await ImageModel.deleteMany({ path: { $in: paths } });
}

export async function serveImage(req: Request, res: Response, next: NextFunction) {
  try {
    const image = process.env.MONGODB_URI
      ? await ImageModel.findOne({ path: req.path }).exec()
      : memory.get(req.path);
    if (!image) return res.status(404).end();

    // The address is unique to this photo, so browsers can keep it
    res.set({
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    res.send(image.data);
  } catch (error) {
    next(error);
  }
}
