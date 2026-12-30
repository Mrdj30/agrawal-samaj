import crypto from "crypto";
import { getServerSession } from "@/lib/auth/serverAuth";

export interface RequestUser {
  email: string;
  memberCode: string;
  name: string;
  role: "member" | "admin";
  status: "approved";
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

function getTokenSecret(): string {
  return (
    process.env.MOBILE_TOKEN_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.PIN_SESSION_SECRET ||
    "samaj-mobile-bearer-hmac-v1"
  );
}

/**
 * Issues a stateless HMAC-SHA256 signed Bearer token so mobile authentication
 * works reliably across Vercel serverless cold starts and multiple instances.
 */
export function issueMobileToken(payload: {
  email: string;
  memberCode: string;
  name: string;
  role: "member" | "admin";
}): string {
  const body = {
    email: payload.email.trim().toLowerCase(),
    memberCode: payload.memberCode,
    name: payload.name,
    role: payload.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getTokenSecret())
    .update(encoded)
    .digest("base64url");
  return `st1.${encoded}.${sig}`;
}

function verifyMobileToken(token: string): RequestUser | null {
  if (!token.startsWith("st1.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getTokenSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as {
      email?: string;
      memberCode?: string;
      name?: string;
      role?: "member" | "admin";
      exp?: number;
    };
    if (!data.email || !data.memberCode || !data.role) return null;
    if (typeof data.exp !== "number" || Date.now() > data.exp) return null;
    return {
      email: data.email.trim().toLowerCase(),
      memberCode: data.memberCode,
      name: data.name || data.email,
      role: data.role,
      status: "approved",
    };
  } catch {
    return null;
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __samajMobileTokens:
    | Map<
        string,
        { email: string; memberCode: string; name: string; role: "member" | "admin" }
      >
    | undefined;
}

/**
 * Resolves the authenticated user from either:
 *  - Mobile app stateless HMAC Bearer token (`Authorization: Bearer st1.<...>`)
 *  - Legacy in-memory Bearer token
 *  - Website httpOnly session cookie (`getServerSession()`)
 */
export async function getAuthenticatedUser(
  request: Request
): Promise<RequestUser | null> {
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const signed = verifyMobileToken(token);
      if (signed) return signed;

      if (globalThis.__samajMobileTokens) {
        const entry = globalThis.__samajMobileTokens.get(token);
        if (entry) {
          return {
            email: entry.email,
            memberCode: entry.memberCode,
            name: entry.name,
            role: entry.role,
            status: "approved",
          };
        }
      }
    }
  }

  const session = await getServerSession();
  if (!session || session.user.status !== "approved") return null;

  return {
    email: (session.user.email ?? `${session.user.memberCode}@example.com`)
      .trim()
      .toLowerCase(),
    memberCode: session.user.memberCode,
    name: session.user.name,
    role: session.user.role,
    status: "approved",
  };
}
