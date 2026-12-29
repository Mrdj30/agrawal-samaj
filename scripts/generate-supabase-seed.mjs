/**
 * Generates an idempotent `supabase/seed.sql` from `src/data/seed.json`.
 * Safe to run once in the Supabase SQL Editor (after migrations 0001–0005).
 * Uses ON CONFLICT (...) DO NOTHING everywhere.
 *
 * Usage: node scripts/generate-supabase-seed.mjs
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const seed = JSON.parse(
  fs.readFileSync(path.join(root, "src/data/seed.json"), "utf8")
);

function sqlStr(val) {
  if (val === undefined || val === null || val === "") return "null";
  return `'${String(val).replaceAll("'", "''")}'`;
}

function sqlDate(val) {
  if (!val) return "null";
  const s = String(val).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `'${s}'::date`;
  return "null";
}

function sqlBool(val) {
  return val ? "true" : "false";
}

function sqlInt(val) {
  if (val === undefined || val === null || Number.isNaN(Number(val))) return "null";
  return String(Math.round(Number(val)));
}

function sqlTextArray(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return "'{}'::text[]";
  const escaped = arr.map((item) => `"${String(item).replaceAll('"', '\\"')}"`).join(",");
  return `'{${escaped.replaceAll("'", "''")}}'::text[]`;
}

function monthNum(m) {
  const map = {
    Jan: "01",
    Feb: "02",
    Mar: "03",
    Apr: "04",
    May: "05",
    Jun: "06",
    Jul: "07",
    Aug: "08",
    Sep: "09",
    Oct: "10",
    Nov: "11",
    Dec: "12",
  };
  return map[m?.slice(0, 3)] ?? "01";
}

const lines = [
  "-- ============================================================================",
  "-- Akola Agrawal Samaj — Idempotent Seed Data (generated from src/data/seed.json)",
  "-- Run AFTER migrations 0001–0005 in the Supabase SQL Editor.",
  "-- Safe to re-run: all inserts use ON CONFLICT DO NOTHING.",
  "-- ============================================================================",
  "",
  "begin;",
  "",
  "-- 1. Families (100 records)",
];

for (const f of seed.families) {
  lines.push(
    `insert into public.families (family_code, family_name, head_member_name, gotra, city, designated_contact_phone, area, address_line, pincode, native_place, total_members_verified) values (${sqlStr(f.familyCode)}, ${sqlStr(f.familyName)}, ${sqlStr(f.headName)}, ${sqlStr(f.gotra)}, ${sqlStr(f.city || "Akola")}, ${sqlStr(f.designatedContact)}, ${sqlStr(f.area)}, ${sqlStr(f.addressLine)}, ${sqlStr(f.pincode)}, ${sqlStr(f.nativePlace)}, ${sqlBool(f.totalMembersVerified)}) on conflict (family_code) do nothing;`
  );
}

lines.push("", "-- 2. Members (~354 records, linked by family_code)");
for (const m of seed.adminMembers) {
  const fam = seed.families.find((f) => f.id === m.familyId);
  const famCodeSql = fam
    ? `(select id from public.families where family_code = ${sqlStr(fam.familyCode)} limit 1)`
    : "null";
  const genderSql =
    m.gender === "male" || m.gender === "female" || m.gender === "other"
      ? `${sqlStr(m.gender)}::gender_type`
      : "null";
  const maritalSql =
    m.maritalStatus === "single" ||
    m.maritalStatus === "married" ||
    m.maritalStatus === "widowed" ||
    m.maritalStatus === "divorced"
      ? `${sqlStr(m.maritalStatus)}::marital_status_type`
      : "null";
  const statusSql = `${sqlStr(m.status || "approved")}::approval_status`;
  const isHead = m.relationship === "Head";
  lines.push(
    `insert into public.members (member_code, family_id, full_name, email, relationship, dob, anniversary, blood_group, gender, occupation, education, marital_status, native_place, current_city, photo_url, is_blood_donor, is_family_head, status) values (${sqlStr(m.memberCode)}, ${famCodeSql}, ${sqlStr(m.fullName)}, ${sqlStr(m.email)}, ${sqlStr(m.relationship)}, ${sqlDate(m.dob)}, ${sqlDate(m.anniversary)}, ${sqlStr(m.bloodGroup)}, ${genderSql}, ${sqlStr(m.occupation)}, ${sqlStr(m.education)}, ${maritalSql}, ${sqlStr(m.nativePlace)}, ${sqlStr(m.currentCity || "Akola")}, ${sqlStr(m.photoUrl)}, ${sqlBool(m.isBloodDonor)}, ${sqlBool(isHead)}, ${statusSql}) on conflict (member_code) do nothing;`
  );
}

lines.push("", "-- 3. Isolated private contacts (adults with demo phone numbers)");
for (const m of seed.adminMembers) {
  if (!m.publicContact) continue;
  lines.push(
    `insert into public.member_private_contacts (member_id, private_mobile, whatsapp_opt_in) select id, ${sqlStr(m.publicContact)}, true from public.members where member_code = ${sqlStr(m.memberCode)} on conflict do nothing;`
  );
}

lines.push("", "-- 4. Blood donors (anonymous donor codes; consent enforced)");
for (const d of seed.bloodDonors) {
  const member = seed.adminMembers.find((m) => m.id === d.memberId);
  if (!member) continue;
  lines.push(
    `insert into public.blood_donors (donor_code, member_id, blood_group, city, available_today, consent_given, last_donated_date, preferred_contact_window, weight_eligible) select ${sqlStr(d.donorCode)}, id, ${sqlStr(d.bloodGroup)}, ${sqlStr(d.city || "Akola")}, ${sqlBool(d.availableToday && d.consentGiven)}, ${sqlBool(d.consentGiven)}, ${sqlDate(d.lastDonatedDate)}, ${sqlStr(d.preferredContactWindow)}, ${sqlBool(d.weightEligible ?? true)} from public.members where member_code = ${sqlStr(member.memberCode)} on conflict (donor_code) do nothing;`
  );
}

lines.push("", "-- 5. Businesses (40 records)");
for (const b of seed.businesses) {
  lines.push(
    `insert into public.businesses (business_code, name, category, city, hours, address, description, business_phone, owner_name, area, email, website, established_year, services, is_verified, status) values (${sqlStr(b.businessCode)}, ${sqlStr(b.name)}, ${sqlStr(b.category)}, ${sqlStr(b.city || "Akola")}, ${sqlStr(b.hours)}, ${sqlStr(b.address)}, ${sqlStr(b.description)}, ${sqlStr(b.businessPhone)}, ${sqlStr(b.ownerName)}, ${sqlStr(b.area)}, ${sqlStr(b.email)}, ${sqlStr(b.website)}, ${sqlInt(b.establishedYear)}, ${sqlTextArray(b.services)}, ${sqlBool(b.isVerified)}, ${sqlStr(b.status || "approved")}::approval_status) on conflict (business_code) do nothing;`
  );
}

lines.push("", "-- 6. Matrimonial profiles (25 records; female 18+, male 21+)");
seed.matrimonialProfiles.forEach((p, idx) => {
  const fallbackMember = seed.adminMembers[idx % seed.adminMembers.length];
  if (!fallbackMember) return;
  const genderSql =
    p.gender === "male" || p.gender === "female"
      ? `${sqlStr(p.gender)}::gender_type`
      : "null";
  const maritalSql =
    p.maritalStatus === "single" ||
    p.maritalStatus === "married" ||
    p.maritalStatus === "widowed" ||
    p.maritalStatus === "divorced"
      ? `${sqlStr(p.maritalStatus)}::marital_status_type`
      : "'single'::marital_status_type";
  lines.push(
    `insert into public.matrimonial_profiles (profile_code, member_id, display_name, age, gotra, city, education_occupation, about, gender, height, education, occupation, income_range, marital_status, native_place, family_background, partner_preferences, consent_given, status) select ${sqlStr(p.profileCode)}, id, ${sqlStr(p.displayName)}, ${sqlInt(p.age)}, ${sqlStr(p.gotra)}, ${sqlStr(p.city)}, ${sqlStr(p.educationOccupation)}, ${sqlStr(p.about)}, ${genderSql}, ${sqlStr(p.height)}, ${sqlStr(p.education)}, ${sqlStr(p.occupation)}, ${sqlStr(p.incomeRange)}, ${maritalSql}, ${sqlStr(p.nativePlace)}, ${sqlStr(p.familyBackground)}, ${sqlStr(p.partnerPreferences)}, true, ${sqlStr(p.status || "approved")}::approval_status from public.members where member_code = ${sqlStr(fallbackMember.memberCode)} on conflict (profile_code) do nothing;`
  );
});

lines.push("", "-- 7. Blood SOS requests (15 records)");
for (const r of seed.bloodSosRequests) {
  lines.push(
    `insert into public.blood_sos_requests (sos_code, blood_group, units_needed, hospital_city, city, hospital_name, status) values (${sqlStr(r.sosCode)}, ${sqlStr(r.bloodGroup)}, ${sqlInt(r.unitsNeeded || 1)}, ${sqlStr(`${r.hospital}, ${r.city}`)}, ${sqlStr(r.city || "Akola")}, ${sqlStr(r.hospital)}, ${sqlStr(r.status || "pending")}::blood_sos_status) on conflict (sos_code) do nothing;`
  );
}

lines.push("", "-- 8. Events (10 records)");
for (const e of seed.events) {
  const isoDate = `${e.year}-${monthNum(e.month)}-${String(e.dayNumber).padStart(2, "0")}`;
  lines.push(
    `insert into public.events (title, event_date, time_label, venue, is_published) select ${sqlStr(e.title)}, '${isoDate}'::date, ${sqlStr(e.time)}, ${sqlStr(e.venue)}, true where not exists (select 1 from public.events where title = ${sqlStr(e.title)} and event_date = '${isoDate}'::date);`
  );
}

lines.push("", "-- 9. Gallery albums (8 records)");
for (const g of seed.galleryAlbums) {
  lines.push(
    `insert into public.gallery_albums (slug, title, event_date, venue, photo_count, cover_url, is_published) values (${sqlStr(g.slug)}, ${sqlStr(g.title)}, '2026-11-15'::date, ${sqlStr(g.venue)}, ${sqlInt(g.photoCount)}, ${sqlStr(g.photoUrl)}, true) on conflict (slug) do nothing;`
  );
}

lines.push("", "-- 10. Committee members");
const committee = [
  { name: "Rajesh Agrawal", role_title: "President", profession: "Textile merchant", photo_url: "/images/committee-rajesh.jpg", sort_order: 1 },
  { name: "Meena Mittal", role_title: "Secretary", profession: "School principal", photo_url: "/images/committee-meena.jpg", sort_order: 2 },
  { name: "Sanjay Goyal", role_title: "Treasurer", profession: "Chartered accountant", photo_url: "/images/committee-sanjay.jpg", sort_order: 3 },
];
for (const c of committee) {
  lines.push(
    `insert into public.committee_members (name, role_title, profession, photo_url, sort_order, is_active) select ${sqlStr(c.name)}, ${sqlStr(c.role_title)}, ${sqlStr(c.profession)}, ${sqlStr(c.photo_url)}, ${c.sort_order}, true where not exists (select 1 from public.committee_members where name = ${sqlStr(c.name)});`
  );
}

lines.push("", "-- 11. Site content & Shok Sandesh");
lines.push(
  `insert into public.site_content (key, value) values ('hero_title', 'Rooted in Akola. Connected as one.') on conflict (key) do nothing;`
);
lines.push(
  `insert into public.site_content (key, value) values ('introduction', 'Akola Agrawal Samaj brings families together through celebrations, service and everyday support.') on conflict (key) do nothing;`
);
lines.push(
  `insert into public.site_content (key, value) values ('office_phone', '+91 00000 01990') on conflict (key) do nothing;`
);
lines.push(
  `insert into public.site_content (key, value) values ('office_email', 'office@example.com') on conflict (key) do nothing;`
);
lines.push(
  `insert into public.shok_sandesh (title, summary, published_date, is_published) select 'In remembrance', 'The Samaj extends its condolences to the Bansal family.', '2026-12-27'::date, true where not exists (select 1 from public.shok_sandesh where title = 'In remembrance');`
);

lines.push("", "-- 12. Membership approval queue (20 pending requests)");
for (const a of seed.approvalQueue) {
  lines.push(
    `insert into public.membership_requests (reference_code, full_name, phone, gotra, reference_name, status) values (${sqlStr(a.reference)}, ${sqlStr(a.title)}, '+91 00000 00000', 'Garg', ${sqlStr(a.meta)}, 'pending'::approval_status) on conflict (reference_code) do nothing;`
  );
}

lines.push("", "commit;", "");

const outPath = path.join(root, "supabase/seed.sql");
fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log(`Wrote ${outPath} (${lines.length} lines)`);
