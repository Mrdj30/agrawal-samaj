/**
 * Lightweight static site constants so shared layout components
 * (SiteFooter, public pages) never bundle `seed.json` (586 KB).
 */
export const SITE_STATIC = {
  name: "Akola Agrawal Samaj",
  location: "Akola, Maharashtra",
  address: "Samaj Bhavan, Ward 4, Akola, Maharashtra 444001",
  officePhone: "+91 00000 01990",
  officeEmail: "office@example.com",
  demoDate: "Monday, 28 December 2026",
} as const;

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
