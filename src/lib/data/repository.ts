import {
  APPROVAL_QUEUE,
  BLOOD_SOS_REQUESTS,
  BUSINESS_LISTINGS,
  COMMITTEE_MEMBERS,
  FAMILIES,
  GALLERY_ALBUMS,
  MATRIMONIAL_PROFILES,
  UPCOMING_EVENTS,
} from "@/data/dummy";
import { createClient } from "@/lib/supabase/server";
import type {
  ApprovalQueueItem,
  BloodSosRequest,
  BusinessListing,
  CommitteeMember,
  CommunityEvent,
  FamilyMember,
  FamilyRecord,
  GalleryAlbum,
  MatrimonialProfile,
} from "@/types/community";

export const DATA_MODE: "demo" | "supabase" =
  process.env.NEXT_PUBLIC_DATA_MODE === "supabase" ? "supabase" : "demo";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * Directory-safe family query.
 * Uses `public.member_directory_view` which physically excludes `member_private_contacts`.
 * Only the family head's designated public contact is included.
 */
export async function getDirectoryFamilies(): Promise<FamilyRecord[]> {
  if (DATA_MODE === "supabase") {
    if (!isSupabaseConfigured()) {
      throw new Error(
        "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
      );
    }
    const supabase = await createClient();
    const [{ data: families, error: famErr }, { data: members, error: memErr }] =
      await Promise.all([
        supabase
          .from("families")
          .select(
            "id, family_code, family_name, head_member_name, gotra, city, area, address_line, pincode, native_place, total_members_verified, updated_at, designated_contact_phone"
          )
          .order("family_name", { ascending: true }),
        supabase
          .from("member_directory_view")
          .select(
            "id, member_code, family_id, full_name, relationship, dob, anniversary, blood_group, gender, occupation, education, marital_status, native_place, current_city, photo_url, is_blood_donor, is_family_head, public_contact_phone"
          ),
      ]);

    if (famErr) throw famErr;
    if (memErr) throw memErr;

    const byFamily = new Map<string, FamilyMember[]>();
    const famNameMap = new Map<string, string>();
    const famGotraMap = new Map<string, string>();
    for (const f of families ?? []) {
      famNameMap.set(f.id, f.family_name);
      famGotraMap.set(f.id, f.gotra);
    }

    for (const m of members ?? []) {
      if (!m.family_id) continue;
      const list = byFamily.get(m.family_id) ?? [];
      list.push({
        id: m.id,
        memberCode: m.member_code,
        familyId: m.family_id,
        familyName: famNameMap.get(m.family_id) ?? "",
        fullName: m.full_name,
        relationship: (m.relationship as FamilyMember["relationship"]) || "Adult family member",
        gotra: famGotraMap.get(m.family_id) ?? "",
        dob: m.dob ?? "",
        anniversary: m.anniversary ?? undefined,
        bloodGroup: m.blood_group ?? "",
        gender: m.gender ?? undefined,
        occupation: m.occupation ?? undefined,
        education: m.education ?? undefined,
        maritalStatus: m.marital_status ?? undefined,
        nativePlace: m.native_place ?? undefined,
        currentCity: m.current_city ?? undefined,
        photoUrl: m.photo_url ?? undefined,
        isBloodDonor: Boolean(m.is_blood_donor),
        publicContact: m.is_family_head ? m.public_contact_phone ?? undefined : undefined,
        status: "approved",
      });
      byFamily.set(m.family_id, list);
    }

    return (families ?? []).map((f) => {
      const fMembers = byFamily.get(f.id) ?? [];
      const bloodGroups = Array.from(
        new Set(fMembers.map((m) => m.bloodGroup).filter(Boolean))
      );
      return {
        id: f.id,
        familyCode: f.family_code,
        familyName: f.family_name,
        headName: f.head_member_name,
        gotra: f.gotra,
        city: f.city,
        area: f.area ?? undefined,
        addressLine: f.address_line ?? undefined,
        pincode: f.pincode ?? undefined,
        nativePlace: f.native_place ?? undefined,
        totalMembersVerified: Boolean(f.total_members_verified),
        updatedAt: f.updated_at ?? undefined,
        memberCount: fMembers.length,
        bloodGroups,
        designatedContact: f.designated_contact_phone ?? "",
        members: fMembers,
      };
    });
  }

  return FAMILIES.map((fam) => ({
    ...fam,
    members: fam.members.map(({ publicContact, ...rest }) => ({
      ...rest,
      publicContact: rest.relationship === "Head" ? publicContact : undefined,
    })),
  }));
}

export async function getUpcomingEvents(): Promise<CommunityEvent[]> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .select("id, title, event_date, time_label, venue")
      .eq("is_published", true)
      .order("event_date", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((e) => {
      const d = new Date(`${e.event_date}T00:00:00`);
      const monthIndex = d.getMonth();
      const dayNumber = d.getDate();
      return {
        id: e.id,
        day: String(dayNumber).padStart(2, "0"),
        month: MONTH_NAMES[monthIndex] ?? "Jan",
        year: d.getFullYear(),
        monthIndex,
        dayNumber,
        startHour: 10,
        startMinute: 0,
        durationMinutes: 120,
        title: e.title,
        time: e.time_label ?? "10:00 AM",
        venue: e.venue ?? "Samaj Bhavan, Akola",
      };
    });
  }
  return UPCOMING_EVENTS;
}

export async function getCommitteeMembers(): Promise<CommitteeMember[]> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("committee_members")
      .select("id, role_title, name, profession, photo_url")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((c) => ({
      id: c.id,
      role: c.role_title,
      name: c.name,
      profession: c.profession ?? "",
      initials: c.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      photoUrl: c.photo_url ?? "/images/committee-rajesh.jpg",
    }));
  }
  return COMMITTEE_MEMBERS;
}

export async function getSiteContent(): Promise<Record<string, string>> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_content")
      .select("key, value");
    if (error) throw error;
    const out: Record<string, string> = {};
    for (const row of data ?? []) out[row.key] = row.value;
    return out;
  }
  return {
    hero_title: "Rooted in Akola. Connected as one.",
    introduction:
      "Akola Agrawal Samaj brings families together through celebrations, service and everyday support.",
    office_phone: "+91 00000 01990",
    office_email: "office@example.com",
  };
}

export async function getApprovedBusinesses(): Promise<BusinessListing[]> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("status", "approved")
      .order("name", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((b) => ({
      id: b.id,
      businessCode: b.business_code,
      name: b.name,
      category: b.category,
      city: b.city,
      hours: b.hours ?? "",
      address: b.address ?? "",
      description: b.description ?? "",
      businessPhone: b.business_phone,
      ownerName: b.owner_name ?? undefined,
      area: b.area ?? undefined,
      email: b.email ?? undefined,
      website: b.website ?? undefined,
      establishedYear: b.established_year ?? undefined,
      services: b.services ?? [],
      isVerified: Boolean(b.is_verified),
      status: b.status,
    }));
  }
  return BUSINESS_LISTINGS.filter((b) => b.status === "approved");
}

export async function getApprovedMatrimonialProfiles(): Promise<
  MatrimonialProfile[]
> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("matrimonial_profiles")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? [])
      .filter((p) => {
        if (p.gender === "male") return p.age >= 21;
        return p.age >= 18;
      })
      .map((p) => ({
        id: p.id,
        profileCode: p.profile_code,
        displayName: p.display_name,
        age: p.age,
        gotra: p.gotra,
        city: p.city,
        educationOccupation: p.education_occupation,
        about: p.about ?? "",
        gender: p.gender ?? undefined,
        height: p.height ?? undefined,
        education: p.education ?? undefined,
        occupation: p.occupation ?? undefined,
        incomeRange: p.income_range ?? undefined,
        maritalStatus: p.marital_status ?? undefined,
        nativePlace: p.native_place ?? undefined,
        familyBackground: p.family_background ?? undefined,
        partnerPreferences: p.partner_preferences ?? undefined,
        consentGiven: Boolean(p.consent_given),
        status: p.status,
      }));
  }
  return MATRIMONIAL_PROFILES.filter(
    (p) => p.status === "approved" && p.age >= 18
  );
}

export async function getBloodSosRequests(): Promise<BloodSosRequest[]> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("blood_sos_requests")
      .select("id, sos_code, blood_group, units_needed, hospital_name, hospital_city, city, status, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      sosCode: r.sos_code,
      bloodGroup: r.blood_group,
      unitsNeeded: r.units_needed,
      hospital: r.hospital_name ?? r.hospital_city,
      city: r.city ?? "Akola",
      requestedAt: new Date(r.created_at).toLocaleString("en-IN"),
      status: r.status === "fulfilled" ? "fulfilled" : r.status === "matching" ? "matching" : "pending",
    }));
  }
  return BLOOD_SOS_REQUESTS;
}

export async function getGalleryAlbums(): Promise<GalleryAlbum[]> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("gallery_albums")
      .select("id, slug, title, event_date, venue, photo_count, cover_url")
      .eq("is_published", true)
      .order("event_date", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((g) => ({
      id: g.id,
      slug: g.slug,
      title: g.title,
      date: g.event_date,
      photoCount: g.photo_count,
      venue: g.venue,
      accentFrom: "#661D33",
      accentTo: "#471123",
      photoUrl: g.cover_url ?? "/images/gallery-diwali.jpg",
    }));
  }
  return GALLERY_ALBUMS;
}

export async function getAdminApprovalQueue(): Promise<ApprovalQueueItem[]> {
  if (DATA_MODE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("membership_requests")
      .select("id, reference_code, full_name, gotra, reference_name, status")
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((a) => ({
      id: a.id,
      type: "Membership" as const,
      title: a.full_name,
      reference: a.reference_code,
      meta: a.reference_name ?? `Gotra: ${a.gotra}`,
      status: a.status,
    }));
  }
  return APPROVAL_QUEUE;
}
