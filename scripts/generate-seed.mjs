/**
 * Akola Agrawal Samaj — Deterministic Seed Generator
 * Fixed seed (Mulberry32) produces identical JSON records for BOTH
 * website (`src/data/seed.json`) and mobile app (`mobile/src/data/seed.json`).
 *
 * Obviously fake demo data only:
 * - Phone numbers: +91 00000 xxxxx
 * - Emails: *@example.com
 * - No real people.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function createRng(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20270110);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const intBetween = (min, max) => min + Math.floor(rng() * (max - min + 1));

const GOTRAS = [
  "Garg",
  "Goyal",
  "Mittal",
  "Bansal",
  "Singhal",
  "Kansal",
  "Jindal",
  "Mangal",
  "Nagal",
  "Tayal",
  "Tingal",
  "Bindal",
];

const SURNAMES = [
  "Agrawal",
  "Goyal",
  "Mittal",
  "Bansal",
  "Singhal",
  "Kansal",
  "Jindal",
  "Mangal",
  "Tayal",
  "Bindal",
];

const MALE_FIRST = [
  "Rajesh", "Sanjay", "Anil", "Deepak", "Amit", "Rohan", "Aarav", "Ishaan",
  "Nitin", "Vikram", "Pradeep", "Sunil", "Manish", "Harish", "Vivek", "Kunal",
  "Arjun", "Siddharth", "Gaurav", "Pankaj", "Nikhil", "Ashish", "Rakesh", "Mohit",
];

const FEMALE_FIRST = [
  "Sunita", "Meena", "Kavita", "Ananya", "Priya", "Nisha", "Rekha", "Pooja",
  "Seema", "Anjali", "Ritu", "Sneha", "Neha", "Swati", "Shruti", "Kiran",
  "Asha", "Divya", "Komal", "Pallavi", "Vandana", "Jyoti", "Manisha", "Aditi",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const OCCUPATIONS = [
  "Textile merchant", "Chartered accountant", "School principal",
  "Software engineer", "Doctor", "Architect", "Retail owner",
  "Grain trader", "Hardware dealer", "Pharmacist", "Teacher", "Bank officer",
];
const EDUCATIONS = ["B.Com", "M.Com", "B.Tech", "M.Tech", "CA", "MBBS", "B.Arch", "B.A.", "MBA", "B.Sc"];
const AREAS_BY_CITY = {
  Akola: ["Civil Lines", "Market Road", "Ward 4", "Ratanlal Plot", "Jatharpeth", "Toshniwal Layout"],
  Amravati: ["Camp", "Rajapeth", "Rukmini Nagar", "Dastur Nagar"],
  Nagpur: ["Dharampeth", "Sitabuldi", "Ramdaspeth", "Wardhaman Nagar"],
  Pune: ["Kothrud", "Baner", "Shivajinagar", "Aundh"],
};
const BIZ_CATEGORIES = [
  "Retail & textiles",
  "Professional services",
  "Home & construction",
  "Food & grocery",
  "Healthcare & pharmacy",
  "Education & coaching",
  "Electronics & appliances",
];
const BIZ_SUFFIXES = [
  "Textiles", "Accounting", "Hardware", "Foods", "Medicals",
  "Enterprises", "Trading Co.", "Associates", "Emporium", "Opticals",
];
const HOSPITALS = [
  "Civil Hospital", "City Care Hospital", "Samaj Seva Hospital",
  "District Medical Centre", "Saraswati Nursing Home", "Metro Care Hospital",
];

function pickCity() {
  const r = rng();
  if (r < 0.65) return "Akola";
  if (r < 0.80) return "Amravati";
  if (r < 0.90) return "Nagpur";
  return "Pune";
}

function fakePhone(seq) {
  return `+91 00000 ${String(10000 + seq).slice(0, 5)}`;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_UPPER = MONTHS_SHORT.map((m) => m.toUpperCase());

function makeDob(ageYears) {
  const year = 2026 - ageYears;
  const monthIdx = intBetween(0, 11);
  const day = intBetween(1, 28);
  return {
    label: `${pad2(day)} ${MONTHS_SHORT[monthIdx]} ${year}`,
    iso: `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`,
  };
}

// ---------- 1. Generate 100 families (~350 members) ----------
const families = [];
const allMembers = [];
const bloodDonors = [];
let memberSeq = 1001;
let phoneSeq = 1;
let donorSeq = 1;

for (let i = 1; i <= 100; i++) {
  const familyId = `fam-${1000 + i}`;
  const familyCode = `F-${1000 + i}`;
  const surname = pick(SURNAMES);
  const gotra = pick(GOTRAS);
  const city = pickCity();
  const area = pick(AREAS_BY_CITY[city]);
  const familyName = `${surname} family`;
  const targetSize = intBetween(3, 4); // avg 3.5 -> ~350 members
  const designatedContact = fakePhone(phoneSeq++);

  const members = [];

  // Family Head (always 1 per family, adult 34–68)
  const headGender = rng() < 0.85 ? "male" : "female";
  const headFirst = pick(headGender === "male" ? MALE_FIRST : FEMALE_FIRST);
  const headAge = intBetween(34, 68);
  const headDob = makeDob(headAge);
  const headBlood = pick(BLOOD_GROUPS);
  const headId = `m-${memberSeq}`;
  const headCode = `M-${memberSeq}`;
  memberSeq++;
  const headIsDonor = rng() < 0.4;
  const headMember = {
    id: headId,
    memberCode: headCode,
    familyId,
    familyName,
    fullName: `${headFirst} ${surname}`,
    email: `${headFirst.toLowerCase()}.${surname.toLowerCase()}.${i}@example.com`,
    relationship: "Head",
    gotra,
    dob: headDob.label,
    anniversary: `${pad2(intBetween(1, 28))} ${pick(MONTHS_SHORT)}`,
    bloodGroup: headBlood,
    gender: headGender,
    occupation: pick(OCCUPATIONS),
    education: pick(EDUCATIONS),
    maritalStatus: "married",
    nativePlace: "Akola",
    currentCity: city,
    isBloodDonor: headIsDonor,
    publicContact: designatedContact,
    status: "approved",
  };
  members.push(headMember);
  allMembers.push(headMember);

  if (headIsDonor) {
    bloodDonors.push({
      id: `bd-${donorSeq}`,
      donorCode: `Donor D-${String(donorSeq).padStart(3, "0")}`,
      memberId: headId,
      bloodGroup: headBlood,
      city,
      availableToday: rng() < 0.42,
      consentGiven: true,
      lastDonatedDate: `2026-${pad2(intBetween(1, 11))}-${pad2(intBetween(1, 28))}`,
      preferredContactWindow: pick(["9:00 AM–6:00 PM", "10:00 AM–7:00 PM", "Evenings"]),
      weightEligible: true,
      updatedAt: "2026-12-28",
    });
    donorSeq++;
  }

  // Spouse
  const spouseGender = headGender === "male" ? "female" : "male";
  const spouseFirst = pick(spouseGender === "male" ? MALE_FIRST : FEMALE_FIRST);
  const spouseAge = Math.max(24, headAge - intBetween(1, 5));
  const spouseDob = makeDob(spouseAge);
  const spouseBlood = pick(BLOOD_GROUPS);
  const spouseId = `m-${memberSeq}`;
  const spouseCode = `M-${memberSeq}`;
  memberSeq++;
  const spouseIsDonor = rng() < 0.4;
  const spouseMember = {
    id: spouseId,
    memberCode: spouseCode,
    familyId,
    familyName,
    fullName: `${spouseFirst} ${surname}`,
    email: `${spouseFirst.toLowerCase()}.${surname.toLowerCase()}.${i}@example.com`,
    relationship: "Spouse",
    gotra,
    dob: spouseDob.label,
    anniversary: headMember.anniversary,
    bloodGroup: spouseBlood,
    gender: spouseGender,
    occupation: pick(OCCUPATIONS),
    education: pick(EDUCATIONS),
    maritalStatus: "married",
    nativePlace: pick(["Akola", "Amravati", "Nagpur"]),
    currentCity: city,
    isBloodDonor: spouseIsDonor,
    status: "approved",
  };
  members.push(spouseMember);
  allMembers.push(spouseMember);

  if (spouseIsDonor) {
    bloodDonors.push({
      id: `bd-${donorSeq}`,
      donorCode: `Donor D-${String(donorSeq).padStart(3, "0")}`,
      memberId: spouseId,
      bloodGroup: spouseBlood,
      city,
      availableToday: rng() < 0.4,
      consentGiven: true,
      lastDonatedDate: `2026-${pad2(intBetween(1, 11))}-${pad2(intBetween(1, 28))}`,
      preferredContactWindow: pick(["9:00 AM–6:00 PM", "Evenings", "Weekends"]),
      weightEligible: true,
      updatedAt: "2026-12-28",
    });
    donorSeq++;
  }

  // Remaining members: mix of adult children & minors (children have NO mobile!)
  for (let m = 2; m < targetSize; m++) {
    const childGender = rng() < 0.5 ? "male" : "female";
    const childFirst = pick(childGender === "male" ? MALE_FIRST : FEMALE_FIRST);
    const isMinor = rng() < 0.45;
    const childAge = isMinor ? intBetween(4, 17) : intBetween(18, Math.max(20, headAge - 20));
    const childDob = makeDob(childAge);
    const childBlood = pick(BLOOD_GROUPS);
    const childId = `m-${memberSeq}`;
    const childCode = `M-${memberSeq}`;
    memberSeq++;
    const isDonor = !isMinor && rng() < 0.4;

    const childMember = {
      id: childId,
      memberCode: childCode,
      familyId,
      familyName,
      fullName: `${childFirst} ${surname}`,
      // Children have no email/mobile
      ...(isMinor
        ? {}
        : { email: `${childFirst.toLowerCase()}.${surname.toLowerCase()}.${memberSeq}@example.com` }),
      relationship: childGender === "male" ? "Son" : "Daughter",
      gotra,
      dob: childDob.label,
      bloodGroup: childBlood,
      gender: childGender,
      occupation: isMinor ? "Student" : pick(OCCUPATIONS),
      education: isMinor ? "School" : pick(EDUCATIONS),
      maritalStatus: "single",
      nativePlace: "Akola",
      currentCity: city,
      isBloodDonor: isDonor,
      status: "approved",
    };
    members.push(childMember);
    allMembers.push(childMember);

    if (isDonor) {
      bloodDonors.push({
        id: `bd-${donorSeq}`,
        donorCode: `Donor D-${String(donorSeq).padStart(3, "0")}`,
        memberId: childId,
        bloodGroup: childBlood,
        city,
        availableToday: rng() < 0.4,
        consentGiven: true,
        lastDonatedDate: `2026-${pad2(intBetween(1, 11))}-${pad2(intBetween(1, 28))}`,
        preferredContactWindow: pick(["10:00 AM–6:00 PM", "Evenings"]),
        weightEligible: true,
        updatedAt: "2026-12-28",
      });
      donorSeq++;
    }
  }

  const bloodGroups = Array.from(new Set(members.map((x) => x.bloodGroup)));
  families.push({
    id: familyId,
    familyCode,
    familyName,
    headName: headMember.fullName,
    gotra,
    city,
    area,
    addressLine: `Plot ${intBetween(1, 95)}, ${area}, ${city}`,
    pincode: city === "Akola" ? "444001" : city === "Amravati" ? "444601" : city === "Nagpur" ? "440010" : "411038",
    nativePlace: "Akola",
    totalMembersVerified: true,
    updatedAt: "2026-12-28",
    memberCount: members.length,
    bloodGroups,
    designatedContact,
    members,
  });
}

// ---------- 2. 40 Businesses ----------
const businesses = Array.from({ length: 40 }, (_, i) => {
  const city = pickCity();
  const surname = pick(SURNAMES);
  const category = pick(BIZ_CATEGORIES);
  return {
    id: `biz-${i + 1}`,
    businessCode: `BIZ-${101 + i}`,
    name: `${surname} ${pick(BIZ_SUFFIXES)}`,
    category,
    city,
    area: pick(AREAS_BY_CITY[city]),
    hours: pick(["Open 10 AM–7 PM", "Mon–Sat, 10 AM–6 PM", "Open 9 AM–8 PM"]),
    address: `${pick(AREAS_BY_CITY[city])}, ${city} (demo)`,
    description: `Trusted Samaj member business providing quality ${category.toLowerCase()} in ${city}.`,
    businessPhone: fakePhone(phoneSeq++),
    ownerName: `${pick(MALE_FIRST)} ${surname}`,
    establishedYear: intBetween(1992, 2024),
    isVerified: true,
    status: "approved",
  };
});

// ---------- 3. 25 Matrimonial profiles (women 18+, men 21+) ----------
const matrimonialProfiles = Array.from({ length: 25 }, (_, i) => {
  const gender = i % 2 === 0 ? "female" : "male";
  const first = pick(gender === "female" ? FEMALE_FIRST : MALE_FIRST);
  const surname = pick(SURNAMES);
  const age = gender === "female" ? intBetween(21, 32) : intBetween(23, 34);
  const edu = pick(EDUCATIONS);
  const occ = pick(OCCUPATIONS);
  return {
    id: `mat-${i + 1}`,
    profileCode: `M-${201 + i}`,
    displayName: `${first} ${surname}`,
    age,
    gotra: pick(GOTRAS),
    city: pickCity(),
    educationOccupation: `${edu} · ${occ}`,
    about: "Warm, family-oriented individual looking for a compatible partner from the Agrawal Samaj.",
    gender,
    education: edu,
    occupation: occ,
    maritalStatus: "single",
    nativePlace: "Akola",
    consentGiven: true,
    status: "approved",
  };
});

// ---------- 4. 15 Blood SOS requests ----------
const bloodSosRequests = Array.from({ length: 15 }, (_, i) => {
  const statuses = ["matching", "fulfilled", "pending"];
  return {
    id: `sos-${i + 1}`,
    sosCode: `SOS-${String(101 + i).padStart(4, "0")}`,
    bloodGroup: pick(BLOOD_GROUPS),
    unitsNeeded: intBetween(1, 3),
    hospital: pick(HOSPITALS),
    city: pickCity(),
    requestedAt: `${intBetween(10, 28)} Dec, ${intBetween(8, 19)}:${pad2(intBetween(0, 59))}`,
    status: i < 5 ? "matching" : i < 12 ? "fulfilled" : statuses[i % 3],
  };
});

// ---------- 5. 10 Upcoming events (2027) ----------
const EVENT_TITLES = [
  "New Year Samaj Milan",
  "Community service day",
  "Family fellowship & high tea",
  "Annual general body meeting",
  "Health checkup camp",
  "Youth career guidance session",
  "Mahila Mandal cultural evening",
  "Blood donation drive",
  "Senior citizens honour meet",
  "Holi Sneha Milan",
];
const events = EVENT_TITLES.map((title, i) => {
  const monthIndex = Math.min(5, Math.floor(i / 2));
  const dayNumber = i % 2 === 0 ? 10 : 24;
  return {
    id: `ev-${i + 1}`,
    day: pad2(dayNumber),
    month: MONTHS_UPPER[monthIndex],
    year: 2027,
    monthIndex,
    dayNumber,
    startHour: i % 2 === 0 ? 10 : 16,
    startMinute: i % 2 === 0 ? 0 : 30,
    durationMinutes: 120,
    title,
    time: i % 2 === 0 ? "10:00 AM" : "4:30 PM",
    venue: i % 3 === 0 ? "Samaj Bhavan Hall" : "Samaj Bhavan",
  };
});

// ---------- 6. 8 Gallery albums ----------
const ALBUM_TITLES = [
  "Diwali Milan",
  "Community lunch",
  "Annual sports morning",
  "Health camp 2026",
  "Youth meet",
  "Independence Day celebration",
  "Mahila Mandalutsav",
  "Holi gathering",
];
const galleryAlbums = ALBUM_TITLES.map((title, i) => ({
  id: `alb-${i + 1}`,
  slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  title,
  date: `${pad2(intBetween(1, 28))} ${pick(["Sep", "Oct", "Nov", "Dec"])} 2026`,
  photoCount: intBetween(12, 36),
  venue: "Samaj Bhavan",
  accentFrom: i % 2 === 0 ? "#661D33" : "#471123",
  accentTo: i % 2 === 0 ? "#D08937" : "#8C3B4A",
  photoUrl: i % 2 === 0 ? "/images/gallery-diwali.jpg" : "/images/gallery-lunch.jpg",
}));

// ---------- 7. 20 Pending approvals ----------
const APPROVAL_TYPES = ["Membership", "Blood SOS", "Business", "Matrimonial"];
const approvalQueue = Array.from({ length: 20 }, (_, i) => {
  const type = APPROVAL_TYPES[i % 4];
  const name = `${pick(i % 2 === 0 ? FEMALE_FIRST : MALE_FIRST)} ${pick(SURNAMES)}`;
  return {
    id: `aq-${i + 1}`,
    type,
    title:
      type === "Membership"
        ? `Membership · ${name}`
        : type === "Blood SOS"
        ? `Blood SOS · ${pick(BLOOD_GROUPS)} request`
        : type === "Business"
        ? `Business · ${pick(SURNAMES)} ${pick(BIZ_SUFFIXES)}`
        : `Matrimonial · ${name}`,
    reference:
      type === "Membership"
        ? `M-${2001 + i}`
        : type === "Blood SOS"
        ? `SOS-${201 + i}`
        : type === "Business"
        ? `BIZ-${201 + i}`
        : `M-${301 + i}`,
    meta: `${pickCity()} · ${intBetween(20, 28)} Dec`,
    status: "pending",
  };
});

const dataset = {
  seed: 20270110,
  families,
  adminMembers: allMembers,
  bloodDonors,
  businesses,
  matrimonialProfiles,
  bloodSosRequests,
  events,
  galleryAlbums,
  approvalQueue,
};

const json = JSON.stringify(dataset, null, 2);
fs.writeFileSync(path.join(ROOT, "src/data/seed.json"), json, "utf8");
fs.writeFileSync(path.join(ROOT, "mobile/src/data/seed.json"), json, "utf8");

console.log(
  `Seeded deterministically: ${families.length} families, ${allMembers.length} members, ${bloodDonors.length} consented blood donors (${bloodDonors.filter((d) => d.availableToday).length} available today), ${businesses.length} businesses, ${matrimonialProfiles.length} matrimonial, ${bloodSosRequests.length} SOS, ${events.length} events, ${galleryAlbums.length} albums, ${approvalQueue.length} pending approvals.`
);
