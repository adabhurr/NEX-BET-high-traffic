import { apiRead } from "@/lib/api";
export function GET(req: Request) {
  return apiRead(req, "user", async (u) => ({
    id: u!.id,
    name: u!.name,
    username: u!.username,
    email: u!.email,
    image: u!.image,
    createdAt: u!.createdAt,
  }));
}
