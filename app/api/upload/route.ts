import { NextResponse } from "next/server";
import { z } from "zod";
import { settings } from "@/services/public";
import { current } from "@/lib/permissions";
import { FormError } from "@/lib/validation";
import { saveImage } from "@/services/media";
import { limit } from "@/services/limits";
export async function POST(req: Request) {
  const origin = process.env.NEXTAUTH_URL;

  if (!origin || req.headers.get("origin") !== new URL(origin).origin)
    return NextResponse.json({ error: "Untrusted origin." }, { status: 403 });

  const user = await current();
  if (!user)
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  if (user.role !== "ADMIN" && (await settings())?.maintenance)
    return NextResponse.json(
      { error: "Maintenance in progress." },
      { status: 503 },
    );

  const size = Number(req.headers.get("content-length"));

  if (!size || size > 3400000)
    return NextResponse.json(
      { error: "Upload limit is 3 MB." },
      { status: 413 },
    );

  try {
    await limit("upload:" + user.id, 25, 3600);

    const data = await req.formData(),
      purpose = z
        .enum(["game", "content", "avatar", "support"])
        .parse(data.get("purpose"));

    if ((purpose === "game" || purpose === "content") && user.role !== "ADMIN")
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      );

    const file = data.get("file");
    if (!(file instanceof File)) throw new FormError("Choose an image.");

    return NextResponse.json({ url: await saveImage(file, purpose, user.id) });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof FormError ? e.message : "Unable to upload image." },
      { status: 400 },
    );
  }
}
