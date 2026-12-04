import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { FormError, type Feedback } from "@/lib/validation";
export async function guarded(fn: () => Promise<Feedback>): Promise<Feedback> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof FormError)
      return { ok: false, message: error.message };

    if (error instanceof ZodError)
      return {
        ok: false,
        message: error.issues
          .map((i) => [i.path.join("."), i.message].filter(Boolean).join(" · "))
          .slice(0, 3)
          .join(" / "),
      };

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return {
        ok: false,
        message: "That name or identifier is already in use.",
      };

    return {
      ok: false,
      message:
        "Unable to complete the request. Check the details and try again.",
    };
  }
}
