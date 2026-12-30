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
  totalFamilies: String(FAMILIES.length),
  totalMembers: String(ADMIN_MEMBERS_TABLE.length),
  pendingApprovalsCount: String(seed.approvalQueue.length),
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

export const IMPORTANT_ANNOUNCEMENTS = [
  {
    id: "post-ann-1",
    title: "Annual general meeting schedule",
    description:
      "All approved Samaj families are invited to attend the annual general meeting at Samaj Bhavan. Agenda includes community hall renovation and scholarship updates.",
    date: "2027-01-17",
    time: "10:30 AM",
    venue: "Samaj Bhavan, Akola",
  },
];

export const EVENT_DESCRIPTIONS: Record<string, string> = {
  "ev-1":
    "Join Samaj families across Akola to welcome the new year with blessings, cultural programmes and community lunch.",
  "ev-2":
    "Volunteer drive and community welfare activities organised by Samaj youth and trust members at Samaj Bhavan.",
  "ev-3":
    "An informal morning gathering for families to connect, share updates and enjoy refreshments together.",
  "ev-4":
    "Annual meeting of the trust committee and members covering hall development, accounts and upcoming programmes.",
  "ev-5":
    "Free preventive health screening camp with experienced local doctors for all age groups.",
  "ev-6":
    "Interactive mentoring session for students and young professionals on higher studies and career paths.",
  "ev-7":
    "An evening of music, performances and celebrations led by the Akola Agrawal Mahila Mandal.",
  "ev-8":
    "Community blood donation camp organised in collaboration with local Akola hospitals and blood banks.",
  "ev-9":
    "Felicitation and fellowship meet celebrating the contributions of our respected senior members.",
  "ev-10":
    "Festive Holi gathering with traditional colours, sweets and music for the whole family.",
};

export const COMMITTEE_PORTRAITS: Record<string, number> = {
  "cm-1": require("../../assets/images/committee-rajesh.jpg"),
  "cm-2": require("../../assets/images/committee-meena.jpg"),
  "cm-3": require("../../assets/images/committee-sanjay.jpg"),
};

export const TODAY_CELEBRATIONS_HIGHLIGHT = [
  "Birthday · Kavita Goyal",
  "Anniversary · Nisha & Amit Agrawal",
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
