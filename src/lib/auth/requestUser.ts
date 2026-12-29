import { getServerSession } from "@/lib/auth/serverAuth";

export interface RequestUser {
  email: string;
  memberCode: string;
  name: string;
  role: "member" | "admin";
  status: "approved";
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
 *  - Mobile app Bearer token (`Authorization: Bearer <token>`)
 *  - Website httpOnly session cookie (`getServerSession()`)
 */
export async function getAuthenticatedUser(
  request: Request
): Promise<RequestUser | null> {
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && globalThis.__samajMobileTokens) {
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
