import { z } from "zod";
import { safeLink, trustedOrigins, approvedGameUrl } from "./domain.mjs";
export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,28}$/,
    "Username needs 3–28 lowercase letters, digits or underscores.",
  );
export const email = z.string().trim().toLowerCase().email().max(254);
export const password = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(72)
  .refine(
    (v) => Buffer.byteLength(v, "utf8") <= 72,
    "Use at most 72 UTF-8 bytes.",
  );
export const id = z.string().min(1).max(100);
export const link = z
  .string()
  .max(2048)
  .refine(safeLink, "Use a local path or an HTTPS URL.");
export const origins = () => trustedOrigins(process.env.GAME_ORIGINS);
export const gameUrl = z
  .string()
  .max(2048)
  .refine(
    (v) => approvedGameUrl(v, origins()),
    "Use an HTTPS game address on an approved origin.",
  );
export const textField = (max = 160) => z.string().trim().min(1).max(max);
export const formText = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();
export const checked = (form: FormData, key: string) => form.get(key) === "on";
export class FormError extends Error {}
export type Feedback = { ok: boolean; message: string; href?: string };
