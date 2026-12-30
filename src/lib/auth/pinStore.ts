import crypto from "crypto";
import type { ApprovalStatus } from "@/types/community";
import { readDatabase, writeDatabase } from "@/lib/server/db";

export const DUMMY_OTP_CODE = "123456";
export const TRUSTED_DEVICE_COOKIE = "samaj_trusted_device";
export const OTP_STEP_COOKIE = "samaj_email_otp_verified";
export const DEMO_SESSION_COOKIE = "samaj_demo_session";
export const LAST_ACTIVITY_COOKIE = "samaj_last_activity";
export const MAX_PIN_ATTEMPTS = 5;
export const INACTIVITY_LOCK_MS = 4 * 60 * 1000; // 4 minutes
export const TRUSTED_DEVICE_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days
export const ADMIN_EMAIL_OTP_MAX_AGE_MS = 1000 * 60 * 60 * 24; // 24 hours

/** Validates a safe internal relative redirect path (prevents open redirects). */
export function sanitizeReturnPath(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (
    trimmed.startsWith("/auth") ||
    trimmed.startsWith("/verify-otp") ||
    trimmed.startsWith("/setup-pin")
  ) {
    return null;
  }
  return trimmed;
}

export interface DemoAccount {
  email: string;
  phone: string;
  name: string;
  memberCode: string;
  status: ApprovalStatus;
  role: "member" | "admin";
}

export const DEMO_EMAIL_ACCOUNTS: DemoAccount[] = [
  // Test ADMIN login (separate admin account — NO member ID, family, or blood group)
  {
    email: "admin@example.com",
    phone: "",
    name: "Samaj Administrator",
    memberCode: "ADMIN",
    status: "approved",
    role: "admin",
  },
  // Test MEMBER login (separate member account with unique ID M-1000 — does NOT collide with seeded M-1024)
  {
    email: "member@example.com",
    phone: "+91 00000 01000",
    name: "Kavita Goyal",
    memberCode: "M-1000",
    status: "approved",
    role: "member",
  },
];

export function findDemoAccountByEmail(email: string): DemoAccount | undefined {
  const normalized = email.trim().toLowerCase();
  return DEMO_EMAIL_ACCOUNTS.find(
    (a) => a.email.toLowerCase() === normalized
  );
}

/**
 * Blocks trivially guessable 4-digit PINs:
 * - Repeated digits (0000, 1111, ..., 9999)
 * - Straight ascending or descending sequences (0123, 1234, ..., 9876)
 * - Common pairs/patterns (1212, 1122, 2580, 1357)
 */
export function isWeakPin(pin: string): string | null {
  if (!/^\d{4}$/.test(pin)) {
    return "PIN must be exactly 4 digits.";
  }
  if (/^(\d)\1{3}$/.test(pin)) {
    return "Avoid repeated digits like 0000 or 1111.";
  }
  const d = pin.split("").map(Number);
  const isAsc =
    d[1] === d[0] + 1 && d[2] === d[1] + 1 && d[3] === d[2] + 1;
  const isDesc =
    d[1] === d[0] - 1 && d[2] === d[1] - 1 && d[3] === d[2] - 1;
  if (isAsc || isDesc) {
    return "Avoid sequential PINs like 1234 or 4321.";
  }
  const blocked = new Set(["1212", "1122", "2211", "2580", "0852", "1357", "2468"]);
  if (blocked.has(pin)) {
    return "Choose a less common 4-digit PIN.";
  }
  return null;
}

/** Async salted scrypt hash (non-blocking, ~60ms on server). */
export function hashPinAsync(
  pin: string,
  saltHex?: string
): Promise<{ salt: string; hash: string }> {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  return new Promise((resolve, reject) => {
    crypto.scrypt(pin, salt, 32, { N: 16384, r: 8, p: 1 }, (err, derived) => {
      if (err) reject(err);
      else resolve({ salt, hash: derived.toString("hex") });
    });
  });
}

/** Async constant-time PIN verification (compatible with existing scryptSync hashes). */
export function verifyPinHashAsync(
  pin: string,
  salt: string,
  storedHash: string
): Promise<boolean> {
  return new Promise((resolve) => {
    crypto.scrypt(pin, salt, 32, { N: 16384, r: 8, p: 1 }, (err, derived) => {
      if (err) {
        resolve(false);
        return;
      }
      const expected = Buffer.from(storedHash, "hex");
      if (derived.length !== expected.length) {
        resolve(false);
        return;
      }
      resolve(crypto.timingSafeEqual(derived, expected));
    });
  });
}

/** Salted scrypt hash — never stores plaintext PIN. */
export function hashPin(pin: string, saltHex?: string): {
  salt: string;
  hash: string;
} {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, 32).toString("hex");
  return { salt, hash: derived };
}

/** Constant-time PIN verification. */
export function verifyPinHash(pin: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(storedHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface TrustedDeviceRecord {
  deviceId: string;
  email: string;
  memberCode: string;
  name: string;
  status: ApprovalStatus;
  role: "member" | "admin";
  pinSalt: string;
  pinHash: string;
  failedAttempts: number;
  createdAt: number;
  expiresAt: number;
  lastEmailOtpAt: number;
  sessionVersion: number;
}

interface PinStoreState {
  devices: Map<string, TrustedDeviceRecord>;
  sessionVersions: Map<string, number>;
  accountPins: Map<string, { salt: string; hash: string }>;
}

declare global {
  // eslint-disable-next-line no-var
  var __samajPinStore: PinStoreState | undefined;
}

function getStore(): PinStoreState {
  if (!globalThis.__samajPinStore) {
    globalThis.__samajPinStore = {
      devices: new Map(),
      sessionVersions: new Map(),
      accountPins: new Map(),
    };
  }
  if (!globalThis.__samajPinStore.accountPins) {
    globalThis.__samajPinStore.accountPins = new Map();
  }
  return globalThis.__samajPinStore;
}

export function saveAccountPin(email: string, salt: string, hash: string): void {
  const key = email.trim().toLowerCase();
  getStore().accountPins.set(key, { salt, hash });
  try {
    const db = readDatabase();
    if (!db.accountPins) db.accountPins = {};
    db.accountPins[key] = {
      salt,
      hash,
      failedAttempts: 0,
      updatedAt: new Date().toISOString(),
    };
    writeDatabase(db);
  } catch {
    // Fallback to memory cache if disk is unavailable
  }
}

export function getAccountPin(
  email: string
): { salt: string; hash: string; failedAttempts: number } | null {
  const key = email.trim().toLowerCase();
  try {
    const db = readDatabase();
    const persisted = db.accountPins?.[key];
    if (persisted) {
      return persisted;
    }
  } catch {
    // Ignore disk read error
  }
  const mem = getStore().accountPins.get(key);
  return mem ? { ...mem, failedAttempts: 0 } : null;
}

export function recordAccountPinFailure(email: string): {
  failedAttempts: number;
  remaining: number;
  locked: boolean;
} {
  const key = email.trim().toLowerCase();
  let failedAttempts = 1;
  try {
    const db = readDatabase();
    if (db.accountPins?.[key]) {
      db.accountPins[key].failedAttempts =
        (db.accountPins[key].failedAttempts ?? 0) + 1;
      failedAttempts = db.accountPins[key].failedAttempts;
      writeDatabase(db);
    }
  } catch {
    // Ignore
  }
  const remaining = Math.max(0, MAX_PIN_ATTEMPTS - failedAttempts);
  const locked = failedAttempts >= MAX_PIN_ATTEMPTS;
  if (locked) {
    revokeAllDevicesForEmail(key);
  }
  return { failedAttempts, remaining, locked };
}

export function resetAccountPinFailures(email: string): void {
  const key = email.trim().toLowerCase();
  try {
    const db = readDatabase();
    if (db.accountPins?.[key] && db.accountPins[key].failedAttempts !== 0) {
      db.accountPins[key].failedAttempts = 0;
      writeDatabase(db);
    }
  } catch {
    // Ignore
  }
}

/**
 * Re-trusts a device using the account's EXISTING saved PIN hash
 * so returning users after Logout + Email OTP don't have to create a new PIN.
 */
export function createTrustedDeviceFromExistingPin(
  account: DemoAccount
): TrustedDeviceRecord | null {
  const existingPin = getAccountPin(account.email);
  if (!existingPin) return null;
  const store = getStore();
  const deviceId = crypto.randomBytes(24).toString("hex");
  const now = Date.now();
  const record: TrustedDeviceRecord = {
    deviceId,
    email: account.email.toLowerCase(),
    memberCode: account.memberCode,
    name: account.name,
    status: account.status,
    role: account.role,
    pinSalt: existingPin.salt,
    pinHash: existingPin.hash,
    failedAttempts: 0,
    createdAt: now,
    expiresAt: now + TRUSTED_DEVICE_MAX_AGE_SEC * 1000,
    lastEmailOtpAt: now,
    sessionVersion: getSessionVersion(account.email),
  };
  store.devices.set(deviceId, record);
  return record;
}

export function getSessionVersion(email: string): number {
  const key = email.trim().toLowerCase();
  return getStore().sessionVersions.get(key) ?? 1;
}

export async function createTrustedDeviceAsync(
  account: DemoAccount,
  pin: string
): Promise<TrustedDeviceRecord> {
  const store = getStore();
  const deviceId = crypto.randomBytes(24).toString("hex");
  const { salt, hash } = await hashPinAsync(pin);
  const now = Date.now();
  const record: TrustedDeviceRecord = {
    deviceId,
    email: account.email.toLowerCase(),
    memberCode: account.memberCode,
    name: account.name,
    status: account.status,
    role: account.role,
    pinSalt: salt,
    pinHash: hash,
    failedAttempts: 0,
    createdAt: now,
    expiresAt: now + TRUSTED_DEVICE_MAX_AGE_SEC * 1000,
    lastEmailOtpAt: now,
    sessionVersion: getSessionVersion(account.email),
  };
  store.devices.set(deviceId, record);
  store.accountPins.set(account.email.toLowerCase(), { salt, hash });
  // Persist asynchronously so HTTP response isn't blocked on 540KB disk write
  setImmediate(() => {
    try {
      saveAccountPin(account.email, salt, hash);
    } catch {
      // Already cached in memory
    }
  });
  return record;
}

export function createTrustedDevice(
  account: DemoAccount,
  pin: string
): TrustedDeviceRecord {
  const store = getStore();
  const deviceId = crypto.randomBytes(24).toString("hex");
  const { salt, hash } = hashPin(pin);
  const now = Date.now();
  const record: TrustedDeviceRecord = {
    deviceId,
    email: account.email.toLowerCase(),
    memberCode: account.memberCode,
    name: account.name,
    status: account.status,
    role: account.role,
    pinSalt: salt,
    pinHash: hash,
    failedAttempts: 0,
    createdAt: now,
    expiresAt: now + TRUSTED_DEVICE_MAX_AGE_SEC * 1000,
    lastEmailOtpAt: now,
    sessionVersion: getSessionVersion(account.email),
  };
  store.devices.set(deviceId, record);
  saveAccountPin(account.email, salt, hash);
  return record;
}

export function getTrustedDevice(deviceId?: string): TrustedDeviceRecord | null {
  if (!deviceId) return null;
  const store = getStore();
  const rec = store.devices.get(deviceId);
  if (!rec) return null;
  if (Date.now() > rec.expiresAt) {
    store.devices.delete(deviceId);
    return null;
  }
  if (rec.sessionVersion !== getSessionVersion(rec.email)) {
    store.devices.delete(deviceId);
    return null;
  }
  return rec;
}

export function removeTrustedDevice(deviceId?: string): void {
  if (!deviceId) return;
  getStore().devices.delete(deviceId);
}

export function revokeAllDevicesForEmail(email: string): void {
  const store = getStore();
  const key = email.trim().toLowerCase();
  const nextVersion = getSessionVersion(key) + 1;
  store.sessionVersions.set(key, nextVersion);
  for (const [id, rec] of store.devices.entries()) {
    if (rec.email === key) {
      store.devices.delete(id);
    }
  }
}

export function isDemoOtpAllowed(): boolean {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE ?? "demo";
  if (mode !== "demo") return false;
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEMO_OTP === "true"
  );
}

export function buildCookieOptions(maxAgeSec: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSec,
  };
}
