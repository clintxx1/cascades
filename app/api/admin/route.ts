import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  SESSION_SECONDS,
  createSession,
  isAdmin,
  safeEqual,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/api", // only the API needs it
};

// Session check used by the admin page on load.
export async function GET(req: NextRequest) {
  return NextResponse.json({}, { status: isAdmin(req) ? 200 : 401 });
}

// Login
export async function POST(req: NextRequest) {
  const { passkey } = await req.json().catch(() => ({}));
  const expected = process.env.ADMIN_PASSKEY;

  if (
    !expected ||
    !process.env.ADMIN_SESSION_SECRET ||
    typeof passkey !== "string" ||
    !safeEqual(passkey, expected)
  ) {
    return NextResponse.json({ message: "Incorrect passkey" }, { status: 401 });
  }

  const res = NextResponse.json({ message: "Logged in" }, { status: 200 });
  res.cookies.set(ADMIN_COOKIE, createSession(), {
    ...cookieOptions,
    maxAge: SESSION_SECONDS,
  });
  return res;
}

// Logout
export async function DELETE() {
  const res = NextResponse.json({ message: "Logged out" }, { status: 200 });
  res.cookies.set(ADMIN_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return res;
}
