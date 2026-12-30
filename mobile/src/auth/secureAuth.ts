import { Platform } from "react-native";
import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { apiRequest, clearApiToken } from "@/lib/api";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

// Lightweight in-memory fallback for web preview only (Android/iOS ALWAYS use SecureStore)
const webFallbackStore = new Map<string, string>();

async function secureSet(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    webFallbackStore.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return webFallbackStore.get(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function secureDelete(key: string): Promise<void> {
  if (Platform.OS === "web") {
    webFallbackStore.delete(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const DEMO_OTP = "123456";
export const MAX_PIN_ATTEMPTS = 5;
export const APP_INACTIVITY_LOCK_MS = 2 * 60 * 1000; // 2 minutes

const KEY_SESSION = "samaj_secure_session_v1";
const KEY_PIN_SALT = "samaj_secure_pin_salt_v1";
const KEY_PIN_HASH = "samaj_secure_pin_hash_v1";
const KEY_FAILED = "samaj_secure_pin_failed_v1";
const KEY_PENDING = "samaj_secure_pending_req_v1";
const KEY_LAST_ACTIVITY = "samaj_secure_last_activity_v1";

export async function saveLastActivity(ts: number = Date.now()): Promise<void> {
  await secureSet(KEY_LAST_ACTIVITY, String(ts));
}

export async function loadLastActivity(): Promise<number | null> {
  const raw = await secureGet(KEY_LAST_ACTIVITY);
  if (!raw) return null;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export interface MobileAccount {
  email: string;
  name: string;
  memberCode: string;
  status: "approved" | "pending";
  role: "member" | "admin";
}

export const DEMO_ACCOUNTS: MobileAccount[] = [
  {
    email: "admin@example.com",
    name: "Samaj Administrator",
    memberCode: "ADMIN",
    status: "approved",
    role: "admin",
  },
  {
    email: "member@example.com",
    name: "Kavita Goyal",
    memberCode: "M-1000",
    status: "approved",
    role: "member",
  },
];

export interface PendingMembership {
  fullName: string;
  email: string;
  gotra: string;
  reference: string;
  referenceCode: string;
}

export function findDemoAccount(email: string): MobileAccount | undefined {
  const normalized = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalized);
}

/** Rejects weak PINs like 0000, 1111, 1234, 4321, 1212, 1122. */
export function validateStrongPin(pin: string): string | null {
  if (!/^\d{4}$/.test(pin)) return "PIN must be exactly 4 digits.";
  if (/^(\d)\1{3}$/.test(pin)) return "Avoid repeated digits like 0000 or 1111.";
  const d = pin.split("").map(Number);
  const asc = d[1] === d[0] + 1 && d[2] === d[1] + 1 && d[3] === d[2] + 1;
  const desc = d[1] === d[0] - 1 && d[2] === d[1] - 1 && d[3] === d[2] - 1;
  if (asc || desc) return "Avoid sequential PINs like 1234 or 4321.";
  if (new Set(["1212", "1122", "2211", "2580", "1357", "2468"]).has(pin)) {
    return "Choose a less common 4-digit PIN.";
  }
  return null;
}

async function hashPinWithSalt(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${pin}`
  );
}

export async function saveTrustedSession(
  account: MobileAccount,
  _pin?: string
): Promise<void> {
  // Never store any PIN or PIN hash on the device; only save trusted session metadata.
  await Promise.all([
    secureSet(KEY_SESSION, JSON.stringify(account)),
    secureDelete(KEY_PIN_SALT),
    secureDelete(KEY_PIN_HASH),
    secureSet(KEY_FAILED, "0"),
    secureSet(KEY_LAST_ACTIVITY, String(Date.now())),
  ]);
}

export async function loadTrustedSession(): Promise<{
  account: MobileAccount | null;
  hasPin: boolean;
  failedAttempts: number;
}> {
  try {
    const raw = await secureGet(KEY_SESSION);
    const failedRaw = await secureGet(KEY_FAILED);
    if (!raw) {
      return { account: null, hasPin: false, failedAttempts: 0 };
    }
    const parsed = JSON.parse(raw) as MobileAccount;
    // Repair stale duplicate member ID from before Kavita Goyal was moved to M-1000
    if (
      parsed.email?.trim().toLowerCase() === "member@example.com" &&
      parsed.memberCode === "M-1024"
    ) {
      parsed.memberCode = "M-1000";
      await secureSet(KEY_SESSION, JSON.stringify(parsed));
    }
    return {
      account: parsed,
      hasPin: true,
      failedAttempts: Number(failedRaw ?? "0") || 0,
    };
  } catch {
    return { account: null, hasPin: false, failedAttempts: 0 };
  }
}

export async function verifyStoredPin(pin: string): Promise<{
  ok: boolean;
  locked: boolean;
  unreachable?: boolean;
  attemptsRemaining: number;
  error?: string;
  account?: MobileAccount;
}> {
  const raw = await secureGet(KEY_SESSION);
  if (!raw) {
    return { ok: false, locked: true, attemptsRemaining: 0 };
  }
  const account = JSON.parse(raw) as MobileAccount;
  const res = await apiRequest<{
    ok?: boolean;
    locked?: boolean;
    attemptsRemaining?: number;
    error?: string;
    account?: MobileAccount;
  }>("/api/mobile/pin", {
    method: "POST",
    body: {
      action: "verify",
      email: account.email.trim().toLowerCase(),
      pin,
    },
  });

  if (res.unreachable) {
    return {
      ok: false,
      locked: false,
      unreachable: true,
      attemptsRemaining: MAX_PIN_ATTEMPTS,
      error: res.error || "Cannot reach server.",
    };
  }

  if (res.ok) {
    const freshAccount = res.data?.account ?? account;
    await Promise.all([
      secureSet(KEY_SESSION, JSON.stringify(freshAccount)),
      secureSet(KEY_FAILED, "0"),
      secureSet(KEY_LAST_ACTIVITY, String(Date.now())),
    ]);
    return {
      ok: true,
      locked: false,
      attemptsRemaining: MAX_PIN_ATTEMPTS,
      account: freshAccount,
    };
  }

  const locked = Boolean(res.data?.locked);
  const attemptsRemaining = res.data?.attemptsRemaining ?? 0;
  if (locked) {
    await clearTrustedSession();
  }
  return {
    ok: false,
    locked,
    attemptsRemaining,
    error: res.data?.error || res.error,
  };
}

export async function clearTrustedSession(): Promise<void> {
  await Promise.all([
    secureDelete(KEY_SESSION),
    secureDelete(KEY_PIN_SALT),
    secureDelete(KEY_PIN_HASH),
    secureDelete(KEY_FAILED),
    secureDelete(KEY_LAST_ACTIVITY),
    clearApiToken(),
  ]);
}

export async function savePendingRequest(req: PendingMembership): Promise<void> {
  await secureSet(KEY_PENDING, JSON.stringify(req));
}

export async function loadPendingRequest(): Promise<PendingMembership | null> {
  try {
    const raw = await secureGet(KEY_PENDING);
    return raw ? (JSON.parse(raw) as PendingMembership) : null;
  } catch {
    return null;
  }
}

export async function isBiometricsAvailable(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return hasHardware && enrolled;
  } catch {
    return false;
  }
}

export async function promptBiometrics(): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock Akola Agrawal Samaj",
      cancelLabel: "Use PIN",
      disableDeviceFallback: true,
    });
    return result.success;
  } catch {
    return false;
  }
}

/**
 * Real Supabase Email OTP sign-in (uses the same Supabase Auth accounts as the website).
 */
export async function sendSupabaseEmailOtp(email: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in mobile/.env."
    );
  }
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function verifySupabaseEmailOtp(
  email: string,
  token: string
): Promise<{
  status: "approved" | "pending" | "unregistered";
  account?: MobileAccount;
}> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.trim(),
    type: "email",
  });
  if (error || !data.user) {
    throw new Error(error?.message || "Invalid or expired OTP code.");
  }

  await supabase.rpc("claim_my_member_record");

  const { data: member } = await supabase
    .from("members")
    .select("id, member_code, full_name, status")
    .eq("auth_user_id", data.user.id)
    .maybeSingle();

  if (!member) {
    return { status: "unregistered" };
  }

  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("member_id", member.id);

  const isAdmin = Array.isArray(roles) && roles.length > 0;
  const account: MobileAccount = {
    email: email.trim().toLowerCase(),
    name: member.full_name,
    memberCode: member.member_code,
    status: member.status === "approved" ? "approved" : "pending",
    role: isAdmin ? "admin" : "member",
  };

  return {
    status: member.status === "approved" ? "approved" : "pending",
    account,
  };
}

export async function signOutSupabase(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = getSupabaseClient();
  await supabase.auth.signOut();
}
