import { current } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { privateAttachment } from "@/services/media";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const u = await current();
  if (!u) return new Response(null, { status: 401 });

  const { id } = await params;
  const attachment = await db.upload.findFirst({
    where: { id, purpose: "support" },
  });

  if (!attachment) return new Response(null, { status: 404 });

  const allowed =
    u.role === "ADMIN" ||
    attachment.ownerId === u.id ||
    (await db.supportMessage.findFirst({
      where: { attachment: "/api/attachments/" + id, ticket: { userId: u.id } },
      select: { id: true },
    }));

  if (!allowed) return new Response(null, { status: 404 });

  return new Response(null, {
    status: 302,
    headers: {
      Location: privateAttachment(attachment.publicId),
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
