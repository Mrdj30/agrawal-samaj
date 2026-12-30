import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  clearTrustedSession,
  loadPendingRequest,
  loadTrustedSession,
  saveLastActivity,
  savePendingRequest,
  saveTrustedSession,
  verifyStoredPin,
  type MobileAccount,
  type PendingMembership,
} from "./secureAuth";

interface AuthContextValue {
  ready: boolean;
  isUnlocked: boolean;
  trustedAccount: MobileAccount | null;
  hasPin: boolean;
  pendingEmail: string;
  pendingRequest: PendingMembership | null;
  setPendingEmail: (email: string) => void;
  completePinSetup: (account: MobileAccount, pin: string) => Promise<void>;
  unlockWithPin: (pin: string) => Promise<{
    ok: boolean;
    locked: boolean;
    unreachable?: boolean;
    attemptsRemaining: number;
    error?: string;
    account?: MobileAccount;
  }>;
  unlockSession: () => void;
  lockSession: (returnPath?: string) => void;
  recordActivity: () => void;
  consumeReturnTo: () => string;
  forgotPinAndReset: () => Promise<void>;
  submitMembershipRequest: (data: Omit<PendingMembership, "referenceCode">) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [trustedAccount, setTrustedAccount] = useState<MobileAccount | null>(null);
  const [hasPin, setHasPin] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [pendingRequest, setPendingRequest] = useState<PendingMembership | null>(null);
  const returnToRef = useRef<string>("/(tabs)");
  const lastWriteRef = useRef<number>(0);

  useEffect(() => {
    (async () => {
      const [session, req] = await Promise.all([
        loadTrustedSession(),
        loadPendingRequest(),
      ]);
      setTrustedAccount(session.account);
      setHasPin(session.hasPin);
      setPendingRequest(req);
      setReady(true);
    })();
  }, []);

  const recordActivity = () => {
    const now = Date.now();
    if (now - lastWriteRef.current < 10_000) return;
    lastWriteRef.current = now;
    void saveLastActivity(now);
  };

  const completePinSetup = async (account: MobileAccount, pin: string) => {
    await saveTrustedSession(account, pin);
    lastWriteRef.current = Date.now();
    setTrustedAccount(account);
    setHasPin(true);
    setIsUnlocked(true);
  };

  const unlockWithPin = async (pin: string) => {
    const res = await verifyStoredPin(pin);
    if (res.ok) {
      const now = Date.now();
      lastWriteRef.current = now;
      void saveLastActivity(now);
      if (res.account) {
        setTrustedAccount(res.account);
      }
      setIsUnlocked(true);
    } else if (res.locked) {
      setTrustedAccount(null);
      setHasPin(false);
      setIsUnlocked(false);
    }
    return res;
  };

  const unlockSession = () => {
    const now = Date.now();
    lastWriteRef.current = now;
    void saveLastActivity(now);
    setIsUnlocked(true);
  };

  const lockSession = (returnPath?: string) => {
    if (
      returnPath &&
      returnPath.startsWith("/") &&
      !returnPath.includes("(auth)") &&
      !returnPath.startsWith("/login") &&
      !returnPath.startsWith("/verify-otp") &&
      !returnPath.startsWith("/setup-pin")
    ) {
      returnToRef.current = returnPath;
    }
    setIsUnlocked(false);
  };

  const consumeReturnTo = (): string => {
    const target = returnToRef.current || "/(tabs)";
    returnToRef.current = "/(tabs)";
    return target;
  };

  const forgotPinAndReset = async () => {
    await clearTrustedSession();
    returnToRef.current = "/(tabs)";
    setTrustedAccount(null);
    setHasPin(false);
    setIsUnlocked(false);
  };

  const submitMembershipRequest = async (
    data: Omit<PendingMembership, "referenceCode">
  ) => {
    const record: PendingMembership = { ...data, referenceCode: "M-1042" };
    await savePendingRequest(record);
    setPendingRequest(record);
  };

  return (
    <AuthContext.Provider
      value={{
        ready,
        isUnlocked,
        trustedAccount,
        hasPin,
        pendingEmail,
        pendingRequest,
        setPendingEmail,
        completePinSetup,
        unlockWithPin,
        unlockSession,
        lockSession,
        recordActivity,
        consumeReturnTo,
        forgotPinAndReset,
        submitMembershipRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
