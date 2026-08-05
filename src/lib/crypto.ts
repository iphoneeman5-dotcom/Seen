import { createHash } from "node:crypto";

/** Shared hashing helper — deliberately NOT in a "use server" file, since
 * "use server" modules may only export async Server Actions. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
