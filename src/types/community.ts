export type ApprovalStatus = "approved" | "pending" | "rejected";
export type VerificationBadgeStatus =
  | "verified"
  | "approved"
  | "pending"
  | "loading"
  | "matching"
  | "fulfilled"
  | "delivered"
  | "queued"
  | "failed"
  | "active"
  | "on"
  | "members"
  | "private";

export type Gender = "male" | "female" | "other";
export type MaritalStatus = "single" | "married" | "widowed" | "divorced";

export interface FamilyMember {
  id: string;
  memberCode: string;
  familyId: string;
  familyName: string;
  fullName: string;
  email?: string;
  relationship: "Head" | "Spouse" | "Daughter" | "Son" | "Adult family member";
  gotra: string;
  dob: string;
  anniversary?: string;
  bloodGroup: string;
  /** Optional enriched profile fields (non-breaking) */
  gender?: Gender;
  occupation?: string;
  education?: string;
  maritalStatus?: MaritalStatus;
  nativePlace?: string;
  currentCity?: string;
  photoUrl?: string;
  isBloodDonor?: boolean;
  /** Only family-head designated contact is shown; others render as "Private" */
  publicContact?: string;
  status: ApprovalStatus;
}

export interface FamilyRecord {
  id: string;
  familyCode: string;
  familyName: string;
  headName: string;
  gotra: string;
  city: string;
  /** Optional enriched family fields (non-breaking) */
  area?: string;
  addressLine?: string;
  pincode?: string;
  nativePlace?: string;
  totalMembersVerified?: boolean;
  updatedAt?: string;
  memberCount: number;
  bloodGroups: string[];
  designatedContact: string;
  members: FamilyMember[];
}

export interface BloodDonorProfile {
  id: string;
  donorCode: string; // Anonymous public code e.g. "Donor D-017"
  memberId: string;
  bloodGroup: string;
  city: string;
  availableToday: boolean;
  consentGiven: boolean;
  lastDonatedDate?: string;
  preferredContactWindow?: string;
  weightEligible?: boolean;
  updatedAt?: string;
}

export interface BusinessListing {
  id: string;
  businessCode: string;
  name: string;
  category: string;
  city: string;
  hours: string;
  address: string;
  description: string;
  businessPhone: string;
  /** Optional enriched business fields (non-breaking) */
  ownerName?: string;
  area?: string;
  email?: string;
  website?: string;
  establishedYear?: number;
  services?: string[];
  isVerified?: boolean;
  latitude?: number;
  longitude?: number;
  status: ApprovalStatus;
}

export interface MatrimonialProfile {
  id: string;
  profileCode: string;
  displayName: string;
  age: number;
  gotra: string;
  city: string;
  educationOccupation: string;
  about: string;
  /** Optional enriched matrimonial fields (non-breaking; opt-in & 18+) */
  gender?: Gender;
  height?: string;
  education?: string;
  occupation?: string;
  incomeRange?: string;
  maritalStatus?: MaritalStatus;
  nativePlace?: string;
  familyBackground?: string;
  partnerPreferences?: string;
  consentGiven?: boolean;
  status: ApprovalStatus;
}

export interface BloodSosRequest {
  id: string;
  sosCode: string;
  bloodGroup: string;
  unitsNeeded: number;
  hospital: string;
  hospitalAddress?: string;
  city: string;
  latitude?: number;
  longitude?: number;
  requesterName?: string;
  contact1?: string;
  contact2?: string;
  rejectionReason?: string;
  reviewedAt?: string;
  requestedAt: string;
  status: "matching" | "fulfilled" | "pending" | "rejected";
}

export interface CommunityEvent {
  id: string;
  day: string;
  month: string;
  year: number;
  monthIndex: number; // 0-based (0 = Jan, 1 = Feb, 2 = Mar)
  dayNumber: number;
  startHour: number;
  startMinute: number;
  durationMinutes: number;
  title: string;
  description?: string;
  time: string;
  venue: string;
}

export interface CommitteeMember {
  id: string;
  role: string;
  name: string;
  profession: string;
  initials: string;
  photoUrl: string;
}

export interface GalleryAlbum {
  id: string;
  slug: string;
  title: string;
  date: string;
  photoCount: number;
  venue: string;
  accentFrom: string;
  accentTo: string;
  photoUrl: string;
}

export interface ApprovalQueueItem {
  id: string;
  type: "Membership" | "Blood SOS" | "Business" | "Matrimonial";
  title: string;
  reference: string;
  meta: string;
  status: ApprovalStatus;
}

export interface CelebrationItem {
  id: string;
  name: string;
  date: string;
  whatsappStatus: "Sent" | "Scheduled" | "Not sent";
}

export interface RolePermission {
  role: string;
  members: string;
  approvals: string;
  messages: string;
  content: string;
  manageRoles: string;
}
