import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createSessionToken, sessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  const configuredPassword = process.env.APP_PASSWORD;
  if (!configuredPassword) {
    return NextResponse.json(
      { error: "APP_PASSWORD is not configured." },
      { status: 500 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const suppliedPassword =
    typeof body.password === "string" ? body.password : "";
  const supplied = Buffer.from(suppliedPassword);
  const expected = Buffer.from(configuredPassword);
  const valid =
    supplied.length === expected.length && timingSafeEqual(supplied, expected);

  if (!valid)
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookie.name, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: sessionCookie.maxAge,
  });
  return response;
}
