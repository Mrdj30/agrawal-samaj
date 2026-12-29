import fs from "fs";
import path from "path";
import seedData from "@/data/seed.json";
import type { DemoAccount } from "@/lib/auth/pinStore";
import type { MembershipApplication } from "@/lib/data/membershipApplications";
import type {
  BloodSosRequest,
  BusinessListing,
  CommunityEvent,
  FamilyMember,
  FamilyRecord,
  MatrimonialProfile,
} from "@/types/community";

export interface StoredAccountPin {
  salt: string;
  hash: string;
  failedAttempts: number;
  updatedAt: string;
}

export interface EventRsvpRecord {
  eventId: string;
  userEmail: string;
  memberCode: string;
  userName: string;
  status: "going" | "not_going";
  updatedAt: string;
}

export interface BloodDonationResponse {
  requestId: string;
  userEmail: string;
  memberCode: string;
  userName: string;
  bloodGroup?: string;
  city?: string;
  consentGiven: boolean;
  availableNow: boolean;
  updatedAt: string;
}

export interface HospitalRecord {
  id: string;
  name: string;
  city: string;
  address: string;
  latitude?: number;
  longitude?: number;
  updatedAt: string;
}

export interface SamajDatabase {
  version: number;
  seededAt: string;
  updatedAt: string;
  applications: MembershipApplication[];
  accounts: DemoAccount[];
  accountPins?: Record<string, StoredAccountPin>;
  eventRsvps?: EventRsvpRecord[];
  bloodResponses?: BloodDonationResponse[];
  hospitals?: HospitalRecord[];
  families: FamilyRecord[];
  members: FamilyMember[];
  businesses: BusinessListing[];
  events: CommunityEvent[];
  bloodSosRequests: BloodSosRequest[];
  matrimonialProfiles: MatrimonialProfile[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "samaj-db.json");
const BACKUP_DIR = path.join(DATA_DIR, "backups");
const LEGACY_STORE_PATH = path.join(process.cwd(), ".data", "samaj-store.json");

const BASE_SEED_ACCOUNTS: DemoAccount[] = [
  {
    email: "admin@example.com",
    phone: "",
    name: "Samaj Administrator",
    memberCode: "ADMIN",
    status: "approved",
    role: "admin",
  },
  {
    email: "member@example.com",
    phone: "+91 00000 01000",
    name: "Kavita Goyal",
    memberCode: "M-1000",
    status: "approved",
    role: "member",
  },
];

export function normEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normPhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

function buildInitialSeedDb(): SamajDatabase {
  const now = new Date().toISOString();
  return {
    version: 1,
    seededAt: now,
    updatedAt: now,
    applications: [],
    accounts: [...BASE_SEED_ACCOUNTS],
    families: (seedData.families as FamilyRecord[]) ?? [],
    members: (seedData.adminMembers as FamilyMember[]) ?? [],
    businesses: (seedData.businesses as BusinessListing[]) ?? [],
    events: (seedData.events as CommunityEvent[]) ?? [],
    bloodSosRequests: (seedData.bloodSosRequests as BloodSosRequest[]) ?? [],
    matrimonialProfiles:
      (seedData.matrimonialProfiles as MatrimonialProfile[]) ?? [],
  };
}

declare global {
  // eslint-disable-next-line no-var
  var __samajDbCache:
    | { data: SamajDatabase; mtimeMs: number }
    | undefined;
}

/**
 * Ensures /data/samaj-db.json exists.
 * Caches in memory keyed by file mtimeMs so requests NEVER re-read or re-parse
 * the 530 KB JSON file unless the file was actually modified on disk.
 * Seeds ONLY when the database file does not exist yet.
 */
export function readDatabase(): SamajDatabase {
  if (fs.existsSync(DB_PATH)) {
    try {
      const stat = fs.statSync(DB_PATH);
      const cached = globalThis.__samajDbCache;
      if (cached && cached.mtimeMs === stat.mtimeMs) {
        return cached.data;
      }
      const raw = fs.readFileSync(DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as SamajDatabase;
      globalThis.__samajDbCache = { data: parsed, mtimeMs: stat.mtimeMs };
      return parsed;
    } catch {
      if (globalThis.__samajDbCache) {
        return globalThis.__samajDbCache.data;
      }
    }
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    const initial = buildInitialSeedDb();

    // Non-destructive migration from legacy .data/samaj-store.json if present
    if (fs.existsSync(LEGACY_STORE_PATH)) {
      try {
        if (!fs.existsSync(BACKUP_DIR)) {
          fs.mkdirSync(BACKUP_DIR, { recursive: true });
        }
        const stamp = new Date().toISOString().replace(/[:.]/g, "-");
        fs.copyFileSync(
          LEGACY_STORE_PATH,
          path.join(BACKUP_DIR, `samaj-store-backup-${stamp}.json`)
        );
        const legacy = JSON.parse(
          fs.readFileSync(LEGACY_STORE_PATH, "utf8")
        ) as { applications?: MembershipApplication[]; accounts?: DemoAccount[] };
        if (Array.isArray(legacy.applications)) {
          initial.applications = legacy.applications;
        }
        if (Array.isArray(legacy.accounts)) {
          const map = new Map<string, DemoAccount>();
          for (const a of [...initial.accounts, ...legacy.accounts]) {
            map.set(normEmail(a.email), { ...a, email: normEmail(a.email) });
          }
          initial.accounts = Array.from(map.values());
        }
      } catch {
        // Keep initial seeded DB safely.
      }
    }

    writeDatabase(initial);
    return initial;
  }

  const raw = fs.readFileSync(DB_PATH, "utf8");
  const parsed = JSON.parse(raw) as SamajDatabase;
  const stat = fs.statSync(DB_PATH);
  globalThis.__samajDbCache = { data: parsed, mtimeMs: stat.mtimeMs };
  return parsed;
}

/** Atomic write via temp file + rename, updating the in-memory cache immediately. */
export function writeDatabase(db: SamajDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  db.updatedAt = new Date().toISOString();
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
  try {
    const stat = fs.statSync(DB_PATH);
    globalThis.__samajDbCache = { data: db, mtimeMs: stat.mtimeMs };
  } catch {
    globalThis.__samajDbCache = { data: db, mtimeMs: Date.now() };
  }
}

/** Creates a timestamped backup copy in /data/backups/. */
export function backupDatabase(): string | null {
  if (!fs.existsSync(DB_PATH)) return null;
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const target = path.join(BACKUP_DIR, `samaj-db-${stamp}.json`);
  fs.copyFileSync(DB_PATH, target);
  return target;
}

/**
 * Ensures an approved application has a corresponding FamilyRecord, FamilyMember,
 * and DemoAccount in the database using the EXACT submitted values (never demo defaults).
 */
export function ensureMemberFamilyAndAccount(
  db: SamajDatabase,
  app: MembershipApplication
): { account: DemoAccount; family: FamilyRecord; member: FamilyMember } {
  const email = normEmail(app.email);
  const memberCode =
    app.memberCode || `M-${Math.floor(2000 + Math.random() * 7000)}`;
  app.memberCode = memberCode;

  // 1. Account
  let account = db.accounts.find((a) => normEmail(a.email) === email);
  if (!account) {
    account = {
      email,
      phone: app.mobile,
      name: app.fullName,
      memberCode,
      status: "approved",
      role: "member",
    };
    db.accounts.push(account);
  } else {
    account.name = app.fullName;
    account.phone = app.mobile;
    account.memberCode = memberCode;
    account.status = "approved";
  }

  // 2. Member (exact submitted fields, no fake defaults)
  const familyId = `fam-app-${app.id}`;
  const memberId = `mem-app-${app.id}`;
  let member = db.members.find(
    (m) =>
      m.id === memberId ||
      (m.email && normEmail(m.email) === email) ||
      m.memberCode === memberCode
  );
  if (!member) {
    member = {
      id: memberId,
      memberCode,
      familyId,
      familyName: `${app.fullName.split(/\s+/).pop() || app.gotra} family`,
      fullName: app.fullName,
      email,
      relationship: "Head",
      gotra: app.gotra,
      dob: app.dob,
      bloodGroup: app.bloodGroup,
      gender: app.gender,
      nativePlace: app.city,
      currentCity: app.city,
      isBloodDonor: Boolean(app.bloodDonorConsent),
      publicContact: app.mobile,
      status: "approved",
    };
    db.members.unshift(member);
  }

  // 3. Family (exact submitted fields)
  let family = db.families.find((f) => f.id === member!.familyId);
  if (!family) {
    family = {
      id: familyId,
      familyCode: `FAM-${memberCode.replace(/\D/g, "") || Date.now()}`,
      familyName: member.familyName,
      headName: app.fullName,
      gotra: app.gotra,
      city: app.city,
      area: app.landmark || undefined,
      addressLine: app.address,
      nativePlace: app.city,
      totalMembersVerified: true,
      updatedAt: new Date().toISOString(),
      memberCount: Math.max(1, app.familyCount || 1),
      bloodGroups: app.bloodGroup ? [app.bloodGroup] : [],
      designatedContact: app.mobile,
      members: [member],
    };
    db.families.unshift(family);
  }

  return { account, family, member };
}
