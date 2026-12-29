import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/requestUser";
import { readDatabase, writeDatabase, type HospitalRecord } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/**
 * Saved hospital directory seeded WITHOUT invented coordinates.
 * Admins can pin exact latitude/longitude later via /admin/hospitals.
 */
const DEFAULT_HOSPITALS: HospitalRecord[] = [
  {
    id: "hosp-akola-civil",
    name: "Civil Hospital",
    city: "Akola",
    address: "Civil Hospital Road, Akola, Maharashtra",
    updatedAt: "2026-12-29T00:00:00.000Z",
  },
  {
    id: "hosp-akola-gmc",
    name: "Government Medical College (GMC)",
    city: "Akola",
    address: "Collector Office Road, Akola, Maharashtra",
    updatedAt: "2026-12-29T00:00:00.000Z",
  },
  {
    id: "hosp-amravati-civil",
    name: "Irwin District Hospital",
    city: "Amravati",
    address: "Irwin Square, Amravati, Maharashtra",
    updatedAt: "2026-12-29T00:00:00.000Z",
  },
  {
    id: "hosp-nagpur-gmc",
    name: "Government Medical College & Hospital",
    city: "Nagpur",
    address: "Medical Square, Hanuman Nagar, Nagpur, Maharashtra",
    updatedAt: "2026-12-29T00:00:00.000Z",
  },
  {
    id: "hosp-pune-sassoon",
    name: "Sassoon General Hospital",
    city: "Pune",
    address: "Near Pune Railway Station, Pune, Maharashtra",
    updatedAt: "2026-12-29T00:00:00.000Z",
  },
];

function getOrSeedHospitals(): HospitalRecord[] {
  const db = readDatabase();
  if (!db.hospitals || db.hospitals.length === 0) {
    db.hospitals = DEFAULT_HOSPITALS.map((h) => ({ ...h }));
    writeDatabase(db);
  }
  return db.hospitals;
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const city = (searchParams.get("city") ?? "").trim().toLowerCase();
  const list = getOrSeedHospitals();
  const hospitals = city
    ? list.filter((h) => h.city.toLowerCase() === city)
    : list;

  return NextResponse.json({ ok: true, hospitals });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  let body: {
    id?: string;
    name?: string;
    city?: string;
    address?: string;
    latitude?: number | null;
    longitude?: number | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const name = (body.name ?? "").trim();
  const city = (body.city ?? "").trim();
  const address = (body.address ?? "").trim();
  if (!name || !city || !address) {
    return NextResponse.json(
      { ok: false, error: "Hospital name, city, and address are required." },
      { status: 400 }
    );
  }

  const lat =
    typeof body.latitude === "number" && Number.isFinite(body.latitude)
      ? body.latitude
      : undefined;
  const lng =
    typeof body.longitude === "number" && Number.isFinite(body.longitude)
      ? body.longitude
      : undefined;

  const db = readDatabase();
  if (!db.hospitals) db.hospitals = DEFAULT_HOSPITALS.map((h) => ({ ...h }));
  const now = new Date().toISOString();

  if (body.id) {
    const idx = db.hospitals.findIndex((h) => h.id === body.id);
    if (idx === -1) {
      return NextResponse.json(
        { ok: false, error: "Hospital not found." },
        { status: 404 }
      );
    }
    db.hospitals[idx] = {
      ...db.hospitals[idx],
      name,
      city,
      address,
      latitude: body.latitude === null ? undefined : lat ?? db.hospitals[idx].latitude,
      longitude: body.longitude === null ? undefined : lng ?? db.hospitals[idx].longitude,
      updatedAt: now,
    };
    writeDatabase(db);
    return NextResponse.json({
      ok: true,
      hospital: db.hospitals[idx],
      hospitals: db.hospitals,
    });
  }

  const created: HospitalRecord = {
    id: `hosp-${Date.now()}`,
    name,
    city,
    address,
    latitude: lat,
    longitude: lng,
    updatedAt: now,
  };
  db.hospitals.unshift(created);
  writeDatabase(db);
  return NextResponse.json({
    ok: true,
    hospital: created,
    hospitals: db.hospitals,
  });
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin permission required." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "Missing id." }, { status: 400 });
  }

  const db = readDatabase();
  db.hospitals = (db.hospitals ?? []).filter((h) => h.id !== id);
  writeDatabase(db);
  return NextResponse.json({ ok: true, hospitals: db.hospitals });
}
