import seed from "./seed.json";
import type {
  ApprovalQueueItem,
  BloodDonorProfile,
  BloodSosRequest,
  BusinessListing,
  CelebrationItem,
  CommitteeMember,
  CommunityEvent,
  FamilyMember,
  FamilyRecord,
  GalleryAlbum,
  MatrimonialProfile,
  RolePermission,
} from "@/types/community";

export const FAMILIES = seed.families as FamilyRecord[];
export const ADMIN_MEMBERS_TABLE = seed.adminMembers as FamilyMember[];
export const BLOOD_DONORS = seed.bloodDonors as BloodDonorProfile[];
export const BUSINESS_LISTINGS = seed.businesses as BusinessListing[];
export const MATRIMONIAL_PROFILES =
  seed.matrimonialProfiles as MatrimonialProfile[];
export const BLOOD_SOS_REQUESTS = seed.bloodSosRequests as BloodSosRequest[];
export const UPCOMING_EVENTS = seed.events as CommunityEvent[];
export const GALLERY_ALBUMS = seed.galleryAlbums as GalleryAlbum[];
export const APPROVAL_QUEUE = seed.approvalQueue as ApprovalQueueItem[];

export const BIRTHDAYS_LIST: CelebrationItem[] = [
  { id: "b-1", name: "Kavita Goyal", date: "28 Dec", whatsappStatus: "Sent" },
  {
    id: "b-2",
    name: "Rohan Mittal",
    date: "28 Dec",
    whatsappStatus: "Scheduled",
  },
  {
    id: "b-3",
    name: "Nitin Agrawal",
    date: "29 Dec",
    whatsappStatus: "Scheduled",
  },
];

export const ANNIVERSARIES_LIST: CelebrationItem[] = [
  {
    id: "a-1",
    name: "Nisha & Amit Agrawal",
    date: "28 Dec",
    whatsappStatus: "Scheduled",
  },
  {
    id: "a-2",
    name: "Meena & Rohit Mittal",
    date: "28 Dec",
    whatsappStatus: "Not sent",
  },
];

export const SITE_META = {
  name: "Akola Agrawal Samaj",
  location: "Akola, Maharashtra",
  address: "Samaj Bhavan, Ward 4, Akola, Maharashtra 444001",
  officePhone: "+91 00000 01990",
  officeEmail: "office@example.com",
  demoDate: "Monday, 28 December 2026",
  // Dynamically computed from seed.json — zero hardcoded counts
  totalFamilies: String(FAMILIES.length),
  totalMembers: String(ADMIN_MEMBERS_TABLE.length),
  pendingApprovalsCount: String(
    APPROVAL_QUEUE.filter((a) => a.status === "pending").length
  ),
  todaysBirthdaysCount: String(BIRTHDAYS_LIST.length),
};

export const COMMITTEE_MEMBERS: CommitteeMember[] = [
  {
    id: "cm-1",
    role: "President",
    name: "Rajesh Agrawal",
    profession: "Textile merchant",
    initials: "RA",
    photoUrl: "/images/committee-rajesh.jpg",
  },
  {
    id: "cm-2",
    role: "Secretary",
    name: "Meena Mittal",
    profession: "School principal",
    initials: "MM",
    photoUrl: "/images/committee-meena.jpg",
  },
  {
    id: "cm-3",
    role: "Treasurer",
    name: "Sanjay Goyal",
    profession: "Chartered accountant",
    initials: "SG",
    photoUrl: "/images/committee-sanjay.jpg",
  },
];

export const LATEST_SHOK_SANDESH = {
  title: "In remembrance",
  body: "The Samaj extends its condolences to the Bansal family. · 27 Dec 2026",
};

export const TODAY_CELEBRATIONS_HIGHLIGHT = [
  "Birthday · Kavita Goyal",
  "Anniversary · Nisha & Amit Agrawal",
];

export const ROLE_PERMISSIONS: RolePermission[] = [
  {
    role: "Owner",
    members: "Manage",
    approvals: "All",
    messages: "Send",
    content: "Publish",
    manageRoles: "Allowed",
  },
  {
    role: "Membership admin",
    members: "Manage",
    approvals: "Membership",
    messages: "—",
    content: "—",
    manageRoles: "—",
  },
  {
    role: "Services moderator",
    members: "View",
    approvals: "SOS, business, matrimonial",
    messages: "—",
    content: "—",
    manageRoles: "—",
  },
  {
    role: "Communications admin",
    members: "—",
    approvals: "—",
    messages: "Send",
    content: "Publish",
    manageRoles: "—",
  },
];

export const GOTRA_OPTIONS = [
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

export const BLOOD_GROUP_OPTIONS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
];
