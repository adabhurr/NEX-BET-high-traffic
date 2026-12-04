import { createHash, randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import sharp from "sharp";
import { db } from "@/lib/prisma";
import { FormError } from "@/lib/validation";
type Purpose = "game" | "content" | "avatar" | "support";
function cloud() {
  const name = process.env.CLOUDINARY_CLOUD_NAME,
    key = process.env.CLOUDINARY_API_KEY,
    secret = process.env.CLOUDINARY_API_SECRET;

  if (!name || !key || !secret)
    throw new FormError("Image storage is not configured.");

  return { name, key, secret };
}
function signature(params: Record<string, string>, secret: string) {
  return createHash("sha256")
    .update(
      Object.keys(params)
        .sort()
        .map((k) => k + "=" + params[k])
        .join("&") + secret,
    )
    .digest("hex");
}
export async function saveImage(file: File, purpose: Purpose, ownerId: string) {
  if (file.size <= 0 || file.size > 3 * 1024 * 1024)
    throw new FormError("Choose an image under 3 MB.");

  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;

  try {
    const image = sharp(input, { limitInputPixels: 16000000, failOn: "error" });

    const meta = await image.metadata();

    if (
      !["jpeg", "png", "webp"].includes(meta.format ?? "") ||
      (meta.pages ?? 1) > 1
    )
      throw Error();

    output = await image
      .rotate()
      .resize({
        width: purpose === "avatar" ? 512 : 1800,
        height: purpose === "avatar" ? 512 : 1800,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    throw new FormError(
      "Upload a valid, non-animated JPG, PNG or WebP up to 16 megapixels.",
    );
  }

  const { name, key, secret } = cloud(),
    publicId = "nex-bet/" + purpose + "/" + randomUUID();

  const params = {
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000)),
    type: purpose === "support" ? "authenticated" : "upload",
  };

  const body = new FormData();
  for (const [k, v] of Object.entries(params)) body.set(k, v);

  body.set("api_key", key);
  body.set("signature", signature(params, secret));
  body.set(
    "file",
    new Blob([new Uint8Array(output)], { type: "image/webp" }),
    "image.webp",
  );

  const result = await fetch(
    "https://api.cloudinary.com/v1_1/" +
      encodeURIComponent(name) +
      "/image/upload",
    { method: "POST", body, signal: AbortSignal.timeout(30000) },
  );

  if (!result.ok) throw new FormError("Image storage rejected the upload.");

  const data = await result.json();
  const u = new URL(data.secure_url);

  if (
    u.protocol !== "https:" ||
    u.hostname !== "res.cloudinary.com" ||
    data.public_id !== publicId
  )
    throw new FormError("Image storage returned an unexpected address.");

  const saved = await db.upload.create({
    data: { ownerId, purpose, publicId, url: u.href },
  });

  return purpose === "support" ? "/api/attachments/" + saved.id : saved.url;
}
export function privateAttachment(publicId: string) {
  const { name, key, secret } = cloud();
  const now = Math.floor(Date.now() / 1000);

  const params = {
    public_id: publicId,
    format: "webp",
    type: "authenticated",
    timestamp: String(now),
    expires_at: String(now + 60),
  };

  return (
    "https://api.cloudinary.com/v1_1/" +
    encodeURIComponent(name) +
    "/image/download?" +
    new URLSearchParams({
      ...params,
      api_key: key,
      signature: signature(params, secret),
    })
  );
}
export async function ownedImage(
  raw: FormDataEntryValue | null,
  purpose: Purpose,
  ownerId: string,
  client: Pick<Prisma.TransactionClient, "upload"> = db,
) {
  if (!raw) return null;
  const value = String(raw);

  const exists = await client.upload.findFirst({
    where: {
      purpose,
      ...(purpose === "avatar" || purpose === "support" ? { ownerId } : {}),
      ...(purpose === "support"
        ? { id: value.replace(/^\/api\/attachments\//, "") }
        : { url: value }),
    },
  });

  if (!exists)
    throw new FormError("Choose an image uploaded through this form.");

  return purpose === "support" ? "/api/attachments/" + exists.id : exists.url;
}
