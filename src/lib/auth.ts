import { createHash, createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { VinityUser } from "./types";

export const SESSION_COOKIE_NAME = "vinity_session";
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "vinity-dev-fallback-secret"
  );
}

/**
 * Generates a deterministic user ID for a normalized email address so the
 * same account keeps a constant ID across logins, browsers, and devices.
 */
export function getDeterministicUserId(email: string): string {
  const normalized = email.trim().toLowerCase();
  const digest = createHash("sha256").update(normalized).digest("hex").slice(0, 12);
  return `USR-${digest}`;
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "grinexthegamer@gmail.com").trim().toLowerCase();
}

export function buildUserFromEmail(email: string): VinityUser {
  const normalized = email.trim().toLowerCase();
  return {
    id: getDeterministicUserId(normalized),
    email: normalized,
    value: normalized,
    isAdmin: normalized === getAdminEmail(),
  };
}

interface SessionPayload {
  id: string;
  email: string;
  exp: number;
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(email: string): string {
  const normalized = email.trim().toLowerCase();
  const payload: SessionPayload = {
    id: getDeterministicUserId(normalized),
    email: normalized,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): VinityUser | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const signature = token.slice(dotIdx + 1);
  const expectedSig = signPayload(encoded);

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.email || !payload.id || typeof payload.exp !== "number") return null;
    if (Date.now() > payload.exp) return null;
    return buildUserFromEmail(payload.email);
  } catch {
    return null;
  }
}

export function getSessionUser(req: NextRequest): VinityUser | null {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function attachSessionCookie(res: NextResponse, email: string): void {
  const token = createSessionToken(email);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });
}
