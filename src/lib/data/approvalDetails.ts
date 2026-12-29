import { APPROVAL_QUEUE } from "@/data/dummy";
import type { ApprovalQueueItem } from "@/types/community";

export interface ApprovalFamilyMember {
  name: string;
  relation: string;
  dob: string;
  bloodGroup: string;
}

export interface MembershipApprovalDetail {
  type: "Membership";
  fullProfileHref: string;
  photoUrl: string;
  fullName: string;
  fatherName: string;
  motherName: string;
  dob: string;
  gender: string;
  bloodGroup: string;
  gotra: string;
  address: string;
  landmark: string;
  city: string;
  mobile: string;
  alternateNumber: string;
  whatsappNumber: string;
  email: string;
  familyCount: number;
  familyMembers: ApprovalFamilyMember[];
  localReference: string;
}

export interface BloodSosApprovalDetail {
  type: "Blood SOS";
  fullProfileHref: string;
  patientBloodGroup: string;
  units: number;
  hospital: string;
  city: string;
  contact1: string;
  contact2: string;
  requesterName: string;
  requesterFamily: string;
}

export interface BusinessApprovalDetail {
  type: "Business";
  fullProfileHref: string;
  businessName: string;
  ownerName: string;
  category: string;
  address: string;
  landmark: string;
  city: string;
  businessNumber: string;
  whatsappNumber: string;
}

export interface MatrimonialApprovalDetail {
  type: "Matrimonial";
  fullProfileHref: string;
  fullName: string;
  gender: string;
  dob: string;
  birthPlace: string;
  gotra: string;
  city: string;
  education: string;
  occupation: string;
  currentAddress: string;
  fatherName: string;
  fatherOccupation: string;
  fatherMobile: string;
  motherName: string;
  motherOccupation: string;
  motherMobile: string;
  siblings: string;
  biodataUrl: string;
}

export type ApprovalDetailPayload =
  | MembershipApprovalDetail
  | BloodSosApprovalDetail
  | BusinessApprovalDetail
  | MatrimonialApprovalDetail;

const CITIES = ["Akola", "Akola", "Amravati", "Nagpur", "Pune"];
const GOTRAS = ["Garg", "Goyal", "Mittal", "Bansal", "Singhal", "Kansal"];
const BLOOD_GROUPS = ["O+", "A+", "B+", "AB+", "O-", "A-", "B+", "AB-"];

/**
 * Generates deterministic, realistic fake submitted details for every item
 * in APPROVAL_QUEUE so no approval record is ever empty.
 */
export function buildApprovalDetail(
  item: ApprovalQueueItem,
  index = 0
): ApprovalDetailPayload {
  const city = CITIES[index % CITIES.length];
  const gotra = GOTRAS[index % GOTRAS.length];
  const bg = BLOOD_GROUPS[index % BLOOD_GROUPS.length];
  const num = String(3000 + index * 17).padStart(5, "0");
  const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ".");

  if (item.type === "Blood SOS") {
    return {
      type: "Blood SOS",
      fullProfileHref: "/blood-sos",
      patientBloodGroup: bg,
      units: (index % 3) + 1,
      hospital: index % 2 === 0 ? "Civil Hospital" : "Ojas Multispeciality Hospital",
      city,
      contact1: `+91 00000 ${num}`,
      contact2: `+91 00000 ${String(4000 + index * 13).padStart(5, "0")}`,
      requesterName: item.title,
      requesterFamily: `${gotra} family`,
    };
  }

  if (item.type === "Business") {
    return {
      type: "Business",
      fullProfileHref: "/business",
      businessName: item.title,
      ownerName: `${item.title.split(" ")[0]} Agrawal`,
      category: index % 2 === 0 ? "Retail & textiles" : "Wholesale & grain",
      address: `Shop ${10 + index}, Main Market Road, ${city}`,
      landmark: "Near Samaj Bhavan",
      city,
      businessNumber: `+91 00000 ${num}`,
      whatsappNumber: `+91 00000 ${num}`,
    };
  }

  if (item.type === "Matrimonial") {
    const isFemale = index % 2 === 0;
    return {
      type: "Matrimonial",
      fullProfileHref: "/matrimonial",
      fullName: item.title,
      gender: isFemale ? "Female" : "Male",
      dob: isFemale
        ? `${1998 + (index % 5)}-0${(index % 8) + 1}-14`
        : `${1995 + (index % 5)}-0${(index % 8) + 1}-22`,
      birthPlace: city,
      gotra,
      city,
      education: isFemale ? "MBA Finance" : "B.Tech Computer Science",
      occupation: isFemale ? "Chartered Accountant" : "Software Engineer",
      currentAddress: `Plot ${12 + index}, Civil Lines, ${city}`,
      fatherName: `Ramesh ${gotra}`,
      fatherOccupation: "Business",
      fatherMobile: `+91 00000 ${num}`,
      motherName: `Sunita ${gotra}`,
      motherOccupation: "Homemaker",
      motherMobile: `+91 00000 ${String(5000 + index * 11).padStart(5, "0")}`,
      siblings: "1 younger brother (student)",
      biodataUrl: `/demo-biodata/${item.reference}.pdf`,
    };
  }

  const familyMembers: ApprovalFamilyMember[] = [
    {
      name: `Suresh ${gotra}`,
      relation: "Father",
      dob: "1968-04-10",
      bloodGroup: BLOOD_GROUPS[(index + 1) % BLOOD_GROUPS.length],
    },
    {
      name: `Meera ${gotra}`,
      relation: "Mother",
      dob: "1972-09-18",
      bloodGroup: BLOOD_GROUPS[(index + 2) % BLOOD_GROUPS.length],
    },
  ];

  return {
    type: "Membership",
    fullProfileHref: `/admin/members/${item.reference}`,
    photoUrl:
      index % 2 === 0
        ? "/images/committee-meena.jpg"
        : "/images/committee-rajesh.jpg",
    fullName: item.title,
    fatherName: `Suresh ${gotra}`,
    motherName: `Meera ${gotra}`,
    dob: `${1992 + (index % 10)}-0${(index % 8) + 1}-15`,
    gender: index % 2 === 0 ? "Female" : "Male",
    bloodGroup: bg,
    gotra,
    address: `Plot ${15 + index}, Civil Lines, Ward 4`,
    landmark: "Near Samaj Bhavan",
    city,
    mobile: `+91 00000 ${num}`,
    alternateNumber: `+91 00000 ${String(6000 + index * 7).padStart(5, "0")}`,
    whatsappNumber: `+91 00000 ${num}`,
    email: `${slug}@example.com`,
    familyCount: familyMembers.length + 1,
    familyMembers,
    localReference: "Rajesh Agrawal (M-1001)",
  };
}

export function findApprovalDetailById(id: string): ApprovalDetailPayload | null {
  const idx = APPROVAL_QUEUE.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  return buildApprovalDetail(APPROVAL_QUEUE[idx], idx);
}
