import { createHash, createHmac, timingSafeEqual } from "crypto";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE = "cascades_admin";
export const SESSION_SECONDS = 8 * 60 * 60; // same 8h as the old client-side token

const sign = (value: string) =>
  createHmac("sha256", process.env.ADMIN_SESSION_SECRET as string)
    .update(value)
    .digest("hex");

// Hashing both sides gives timingSafeEqual the equal-length buffers it requires.
export const safeEqual = (a: string, b: string) =>
  timingSafeEqual(
    createHash("sha256").update(a).digest(),
    createHash("sha256").update(b).digest()
  );

export function createSession() {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return `${exp}.${sign(exp)}`;
}

export function isAdmin(req: NextRequest) {
  if (!process.env.ADMIN_SESSION_SECRET) return false;
  const [exp, sig] = (req.cookies.get(ADMIN_COOKIE)?.value ?? "").split(".");
  return (
    !!exp &&
    !!sig &&
    safeEqual(sig, sign(exp)) &&
    Number(exp) > Date.now() / 1000
  );
}
