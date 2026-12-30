"use client";

import * as React from "react";
import {
  AUTH_STORAGE_KEY,
  DUMMY_OTP_CODE,
  findDemoAccount,
  generateMembershipRef,
  normalizeIndianPhone,
  type DemoUser,
} from "@/lib/auth/demoAuth";

interface PendingRequestInfo {
  fullName: string;
  phone: string;
  gotra: string;
  referenceName: string;
  referenceCode: string;
}

interface AuthContextValue {
  user: DemoUser | null;
  pendingPhone: string;
  pendingRequest: PendingRequestInfo | null;
  hydrated: boolean;
  startOtpSignIn: (phone: string) => void;
  verifyOtp: (code: string) => {
    ok: boolean;
    error?: string;
    status?: "approved" | "pending" | "unregistered";
  };
  submitMembershipRequest: (data: Omit<PendingRequestInfo, "referenceCode">) => string;
  setSessionUser: (nextUser: DemoUser | null) => void;
  signOut: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const PENDING_REQ_KEY = "akola_samaj_pending_request";

export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: DemoUser | null;
}) {
  const [user, setUser] = React.useState<DemoUser | null>(initialUser);
  const [pendingPhone, setPendingPhone] = React.useState("");
  const [pendingRequest, setPendingRequest] =
    React.useState<PendingRequestInfo | null>(null);
  const [hydrated, setHydrated] = React.useState(Boolean(initialUser));

  React.useEffect(() => {
    try {
      // Server session is the single source of truth.
      // If server has no unlocked session (logged out or locked), clear any stale localStorage user.
      if (initialUser) {
        setUser(initialUser);
        window.localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify(initialUser)
        );
      } else {
        setUser(null);
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
      const rawReq = window.localStorage.getItem(PENDING_REQ_KEY);
      if (rawReq) {
        setPendingRequest(JSON.parse(rawReq) as PendingRequestInfo);
      }
    } catch {
      // Ignore storage read errors in restricted browsers.
    } finally {
      setHydrated(true);
    }
  }, [initialUser]);

  const persistUser = (nextUser: DemoUser | null) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
        document.cookie = `samaj_demo_status=${nextUser.status}; path=/; max-age=86400; SameSite=Lax`;
      } else {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
        document.cookie =
          "samaj_demo_status=; path=/; max-age=0; SameSite=Lax";
      }
    } catch {
      // Safe fallback.
    }
  };

  const startOtpSignIn = (phone: string) => {
    setPendingPhone(phone);
  };

  const verifyOtp = (
    code: string
  ): {
    ok: boolean;
    error?: string;
    status?: "approved" | "pending" | "unregistered";
  } => {
    const mode = process.env.NEXT_PUBLIC_DATA_MODE ?? "demo";
    const demoAllowed =
      mode === "demo" &&
      (process.env.NODE_ENV !== "production" ||
        process.env.NEXT_PUBLIC_ALLOW_DEMO_OTP === "true");

    if (!demoAllowed) {
      return {
        ok: false,
        error: "Demo OTP is disabled in production. Use Supabase Auth.",
      };
    }

    if (code.trim() !== DUMMY_OTP_CODE) {
      return {
        ok: false,
        error: `Invalid code. Use the demo OTP ${DUMMY_OTP_CODE}.`,
      };
    }

    const account = findDemoAccount(pendingPhone);
    if (account) {
      persistUser(account);
      // Sync httpOnly server-side session cookie for /admin protection
      void fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: pendingPhone, code: code.trim() }),
      }).catch(() => {});
      return {
        ok: true,
        status: account.status === "approved" ? "approved" : "pending",
      };
    }

    // Check if the user just submitted a membership request for this phone
    if (
      pendingRequest &&
      normalizeIndianPhone(pendingRequest.phone) ===
        normalizeIndianPhone(pendingPhone)
    ) {
      const pendingUser: DemoUser = {
        phone: pendingRequest.phone,
        normalizedPhone: normalizeIndianPhone(pendingRequest.phone),
        name: pendingRequest.fullName,
        memberCode: pendingRequest.referenceCode,
        status: "pending",
        role: "member",
      };
      persistUser(pendingUser);
      return { ok: true, status: "pending" };
    }

    return { ok: true, status: "unregistered" };
  };

  const submitMembershipRequest = (
    data: Omit<PendingRequestInfo, "referenceCode">
  ) => {
    const referenceCode = generateMembershipRef();
    const record: PendingRequestInfo = { ...data, referenceCode };
    setPendingRequest(record);
    try {
      window.localStorage.setItem(PENDING_REQ_KEY, JSON.stringify(record));
    } catch {
      // Safe fallback.
    }
    const pendingUser: DemoUser = {
      phone: data.phone,
      normalizedPhone: normalizeIndianPhone(data.phone),
      name: data.fullName,
      memberCode: referenceCode,
      status: "pending",
      role: "member",
    };
    persistUser(pendingUser);
    return referenceCode;
  };

  const signOut = () => {
    persistUser(null);
    setPendingPhone("");
    void fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        pendingPhone,
        pendingRequest,
        hydrated,
        startOtpSignIn,
        verifyOtp,
        submitMembershipRequest,
        setSessionUser: persistUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return ctx;
}
