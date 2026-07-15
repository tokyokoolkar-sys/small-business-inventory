import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "inventory_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("Missing SESSION_SECRET.");
  return value;
}

function signature(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

export function createSessionToken() {
  const payload = `${Date.now() + THIRTY_DAYS * 1000}.${crypto.randomUUID()}`;
  return `${payload}.${signature(payload)}`;
}

export function verifySessionToken(token?: string) {
  if (!token) return false;
  const pieces = token.split(".");
  if (pieces.length !== 3) return false;

  const payload = `${pieces[0]}.${pieces[1]}`;
  const supplied = Buffer.from(pieces[2], "hex");
  const expected = Buffer.from(signature(payload), "hex");
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  )
    return false;

  const expires = Number(pieces[0]);
  return Number.isFinite(expires) && expires > Date.now();
}

export async function hasSession() {
  const store = await cookies();
  return verifySessionToken(store.get(COOKIE_NAME)?.value);
}

export const sessionCookie = {
  name: COOKIE_NAME,
  maxAge: THIRTY_DAYS,
};
